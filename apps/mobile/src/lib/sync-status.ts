import { useSyncExternalStore } from 'react';

import { StorageKey } from '@/constants/storage-keys';
import { deviceStorage } from '@/lib/device-storage';

/**
 * What the last sync with Supabase did, for the Profile > Account row. The time of the last good
 * sync survives restarts; the rest is this run of the app.
 */
export type SyncPhase = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
export type SyncStatus = { phase: SyncPhase; lastSyncedAt: string | null };

let status: SyncStatus = { phase: 'idle', lastSyncedAt: deviceStorage.read<string>(StorageKey.LAST_SYNC) };
const listeners = new Set<() => void>();

function set(next: Partial<SyncStatus>) {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
}

/** No network (fetch never reached the server), as opposed to the server refusing something. */
const isOffline = (e: unknown) => /network request failed|failed to fetch|network error|timed out/i.test(String((e as Error)?.message ?? e));

export const syncStatus = {
  started: () => set({ phase: 'syncing' }),
  succeeded: () => {
    const at = new Date().toISOString();
    deviceStorage.write(StorageKey.LAST_SYNC, at);
    set({ phase: 'synced', lastSyncedAt: at });
  },
  failed: (e: unknown) => set({ phase: isOffline(e) ? 'offline' : 'error' }),
  /** Signed out: forget the last sync, it belonged to that account. */
  reset: () => {
    deviceStorage.remove(StorageKey.LAST_SYNC);
    set({ phase: 'idle', lastSyncedAt: null });
  },
  current: () => status,
};

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

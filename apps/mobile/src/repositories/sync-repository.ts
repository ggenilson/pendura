import { supabase } from '@/lib/supabase';
import { syncStatus } from '@/lib/sync-status';
import { syncDriving } from '@/repositories/driving-sync-repository';
import { syncTheory } from '@/repositories/theory-sync-repository';

let running: Promise<'synced' | 'skipped'> | null = null;

/** Is someone signed in on this phone? False in local-only mode. */
export async function hasSession(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

/**
 * Everything the learner owns, up and down. Driving first (it creates the student row the
 * server expects, or restores the learner on a new phone), then theory. One run at a time;
 * 'skipped' in local-only mode or signed out. The outcome feeds the Profile sync row.
 */
export function syncAll(): Promise<'synced' | 'skipped'> {
  running ??= (async () => {
    if (!supabase) return 'skipped' as const;
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return 'skipped' as const;
    syncStatus.started();
    try {
      await syncDriving(userId);
      await syncTheory();
    } catch (e) {
      syncStatus.failed(e);
      throw e;
    }
    syncStatus.succeeded();
    return 'synced' as const;
  })().finally(() => {
    running = null;
  });
  return running;
}

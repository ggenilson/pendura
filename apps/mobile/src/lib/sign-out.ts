import { StorageKey } from '@/constants/storage-keys';
import { wipeDatabase } from '@/lib/db';
import { deviceStorage } from '@/lib/device-storage';
import { syncStatus } from '@/lib/sync-status';
import { authRepository } from '@/repositories/auth-repository';
import { syncAll } from '@/repositories/sync-repository';

/**
 * Signing out takes the learner's data off this phone: it lives in the account, and the next
 * person to sign in here must not inherit it (nor push it into their own account). Uploads what
 * is left first; `force` skips that when the learner accepts losing unsynced changes (offline).
 */
export async function signOutAndClear({ force = false }: { force?: boolean } = {}) {
  if (!force) await syncAll();
  await authRepository.signOut();
  await wipeDatabase();
  deviceStorage.remove(StorageKey.CLOUD_TRAILS);
  deviceStorage.remove(StorageKey.TRAILS_CLEAR_PENDING);
  syncStatus.reset();
}

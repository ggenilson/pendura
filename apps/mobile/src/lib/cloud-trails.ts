import { StorageKey } from '@/constants/storage-keys';
import { db } from '@/lib/db';
import { deviceStorage } from '@/lib/device-storage';
import { supabase } from '@/lib/supabase';
import { clearTrails, cloudTrailsEnabled } from '@/repositories/driving-sync-repository';
import { syncAll } from '@/repositories/sync-repository';

export { cloudTrailsEnabled };

/**
 * "Save routes to my account". On: finished sessions are queued again so their simplified trail
 * uploads. Off: trails already on the server are erased (GDPR: consent can be withdrawn).
 */
export async function setCloudTrails(enabled: boolean) {
  deviceStorage.write(StorageKey.CLOUD_TRAILS, enabled);
  if (enabled) {
    await db().runAsync('UPDATE sessions SET synced_at = NULL WHERE ended_at IS NOT NULL');
    void syncAll().catch(() => undefined);
    return;
  }
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  if (data.session) await clearTrails(data.session.user.id).catch(() => undefined);
}

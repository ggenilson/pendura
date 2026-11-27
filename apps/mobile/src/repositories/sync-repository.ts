import { supabase } from '@/lib/supabase';
import { syncDriving } from '@/repositories/driving-sync-repository';
import { syncTheory } from '@/repositories/theory-sync-repository';

let running: Promise<'synced' | 'skipped'> | null = null;

/**
 * Everything the learner owns, up and down. Driving first (it creates the student row the
 * server expects), then theory. One run at a time; 'skipped' in local-only mode or signed out.
 */
export function syncAll(): Promise<'synced' | 'skipped'> {
  running ??= (async () => {
    if (!supabase) return 'skipped' as const;
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return 'skipped' as const;
    await syncDriving(userId);
    await syncTheory();
    return 'synced' as const;
  })().finally(() => {
    running = null;
  });
  return running;
}

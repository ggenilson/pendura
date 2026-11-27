import { isStageNumber, STAGE_COUNT, type StageNumber } from '@pendura/shared';

import { db, transaction } from '@/lib/db';
import type { StageProgress } from '@/models/session';

interface ProgressRow {
  stage: number;
  sessions_done: number;
  completed_at: string | null;
  unlocked_at: string | null;
}

export const progressRepository = {
  list: async (): Promise<StageProgress[]> => {
    const rows = await db().getAllAsync<ProgressRow>('SELECT * FROM stage_progress ORDER BY stage');
    return rows
      .filter((row) => isStageNumber(row.stage))
      .map((row) => ({
        stage: row.stage as StageNumber,
        sessionsDone: row.sessions_done,
        completedAt: row.completed_at,
        unlockedAt: row.unlocked_at,
      }));
  },

  /** The tutor confirms the stage criterion was met: complete it and move on. */
  complete: async (stage: StageNumber) => {
    const now = new Date().toISOString();
    await transaction(async (tx) => {
      await tx.runAsync(
        `INSERT INTO stage_progress (stage, sessions_done, completed_at, unlocked_at) VALUES (?, 0, ?, ?)
         ON CONFLICT(stage) DO UPDATE SET completed_at = excluded.completed_at, synced_at = NULL`,
        stage,
        now,
        now,
      );
      if (stage < STAGE_COUNT) {
        await tx.runAsync(
          `INSERT INTO stage_progress (stage, sessions_done, unlocked_at) VALUES (?, 0, ?)
           ON CONFLICT(stage) DO UPDATE SET unlocked_at = COALESCE(unlocked_at, excluded.unlocked_at)`,
          stage + 1,
          now,
        );
      }
      await tx.runAsync('UPDATE learner SET current_stage = MAX(current_stage, ?), updated_at = ?', Math.min(STAGE_COUNT, stage + 1), now);
    });
  },

  /** Opens a future stage early, after the learner confirms the tutor agrees (§4.3). */
  unlock: async (stage: StageNumber) => {
    const now = new Date().toISOString();
    await transaction(async (tx) => {
      for (let s = 1; s <= stage; s += 1) {
        await tx.runAsync(
          `INSERT INTO stage_progress (stage, sessions_done, unlocked_at) VALUES (?, 0, ?)
           ON CONFLICT(stage) DO UPDATE SET unlocked_at = COALESCE(unlocked_at, excluded.unlocked_at)`,
          s,
          now,
        );
      }
      await tx.runAsync('UPDATE learner SET current_stage = MAX(current_stage, ?), updated_at = ?', stage, now);
    });
  },
};

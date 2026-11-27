import type { StageNumber } from '@pendura/shared';

import type { Dashboard } from '@/models/dashboard';

export type StageStatus = 'done' | 'current' | 'open' | 'locked';

/** Done once completed; current = the learner's stage; open = unlocked early; locked otherwise. */
export function stageStatus(data: Pick<Dashboard, 'learner' | 'progress'>, stage: StageNumber): StageStatus {
  const row = data.progress.find((p) => p.stage === stage);
  if (row?.completedAt) return 'done';
  if (stage === data.learner.currentStage) return 'current';
  if (row?.unlockedAt) return 'open';
  return 'locked';
}

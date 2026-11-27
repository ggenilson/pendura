import type { ErrorCategory, Readiness } from '@pendura/shared';

import type { Learner } from '@/models/learner';
import type { MockExam, Session, StageProgress } from '@/models/session';

/** Everything Home needs, computed from local data in one pass. */
export interface Dashboard {
  learner: Learner;
  sessions: Session[];
  mockExams: MockExam[];
  progress: StageProgress[];
  totals: { sessions: number; km: number; hours: number };
  stagesCompleted: number;
  readiness: Readiness;
  /** Days until the exam can be requested; 0 = now; null = no IMT date yet. */
  daysUntilExam: number | null;
  minExamDate: string | null;
  topMistakes: { category: ErrorCategory; count: number }[];
}

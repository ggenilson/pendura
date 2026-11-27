import { computeReadiness, daysUntilExam, minExamDate } from '@pendura/shared';

import type { Dashboard } from '@/models/dashboard';
import { learnerRepository } from '@/repositories/learner-repository';
import { progressRepository } from '@/repositories/progress-repository';
import { mockExamRepository, sessionRepository } from '@/repositories/session-repository';

export const dashboardRepository = {
  load: async (): Promise<Dashboard | null> => {
    const learner = await learnerRepository.get();
    if (!learner) return null;
    const [sessions, mockExams, progress, topMistakes] = await Promise.all([
      sessionRepository.list(),
      mockExamRepository.list(),
      progressRepository.list(),
      sessionRepository.topMistakes(),
    ]);
    const km = sessions.reduce((sum, s) => sum + s.distanceM, 0) / 1000;
    const hours = sessions.reduce((sum, s) => sum + s.durationS, 0) / 3600;
    const stagesCompleted = progress.filter((p) => p.completedAt).length;
    const readiness = computeReadiness({
      stagesCompleted,
      mockExams: mockExams.map((m) => ({ minor: m.minor, serious: m.serious })),
      totalKm: km,
      totalHours: hours,
      sessionDates: sessions.map((s) => s.startedAt),
    });
    return {
      learner,
      sessions,
      mockExams,
      progress,
      totals: { sessions: sessions.length, km, hours },
      stagesCompleted,
      readiness,
      daysUntilExam: daysUntilExam(learner.imtNotifiedAt),
      minExamDate: learner.imtNotifiedAt ? minExamDate(learner.imtNotifiedAt) : null,
      topMistakes,
    };
  },
};

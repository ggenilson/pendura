export const queryKeys = {
  learner: ['learner'] as const,
  sessions: ['sessions'] as const,
  session: (id: string) => ['session', id] as const,
  mockExams: ['mock-exams'] as const,
  mockExam: (id: string) => ['mock-exam', id] as const,
  stageProgress: ['stage-progress'] as const,
  dashboard: ['dashboard'] as const,
  examCenters: ['exam-centers'] as const,
  examCenterContent: (id: string, language: string) => ['exam-center-content', id, language] as const,
  theory: ['theory'] as const,
};

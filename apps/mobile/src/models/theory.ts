import type { AchievementId, TheoryMode } from '@pendura/shared';

export type FeedbackMode = 'instant' | 'end';

export interface TheoryProfile {
  xp: number;
  dailyGoal: number;
  currentStreak: number;
  longestStreak: number;
  lastGoalDate: string | null;
  feedback: FeedbackMode;
}

export interface TheoryCard {
  questionId: string;
  box: number;
  dueAt: number;
  seen: number;
  correct: number;
  favorite: boolean;
}

export interface TheorySession {
  id: string;
  mode: TheoryMode;
  topic: string | null;
  fixedTest: number | null;
  questionIds: string[];
  startedAt: string;
  finishedAt: string | null;
  correct: number;
  wrong: number;
  passed: boolean | null;
  xp: number;
}

export interface TheoryAnswer {
  questionId: string;
  chosen: string;
  correct: boolean;
}

export interface AnswerResult {
  correct: boolean;
  answer: string;
  xp: number;
}

/** What a finished session earned, for the result screen. */
export interface SessionOutcome {
  session: TheorySession;
  answers: TheoryAnswer[];
  xpBefore: number;
  xpAfter: number;
  streakReached: boolean;
  streak: number;
  newAchievements: AchievementId[];
}

/** Everything the Código tab shows. */
export interface TheoryOverview {
  profile: TheoryProfile;
  todayXp: number;
  streak: number;
  total: number;
  answered: number;
  mastered: number;
  missed: number;
  favorites: number;
  dueNow: number;
  readiness: { score: number; ready: boolean };
  topics: { topic: string; total: number; answered: number; mastered: number }[];
  fixedTests: { index: number; size: number; best: number | null; passed: boolean }[];
  recentExams: TheorySession[];
  achievements: { id: AchievementId; unlockedAt: string | null }[];
  weekXp: number;
}

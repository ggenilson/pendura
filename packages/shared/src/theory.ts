/**
 * Theory ("código") study: spaced repetition, XP, levels, streaks, achievements and the mock
 * theory exam rule (PENDURA.md §4.13). Pure functions so the app (offline) and the server
 * (anti-cheat scoring later) compute exactly the same thing.
 */

export const THEORY_MODES = ['daily', 'exam', 'topic', 'fixed', 'missed', 'unanswered', 'favorites', 'blitz'] as const;
export type TheoryMode = (typeof THEORY_MODES)[number];

/**
 * The theory exam format in Portugal: 30 questions in 30 minutes, pass with at most 3 wrong.
 * TODO(confirm): the pass mark against the official IMT rules.
 */
export const THEORY_EXAM = { questions: 30, maxWrong: 3, minutes: 30 } as const;

/**
 * Tests follow the exam format: 30 questions, 30 minutes, an unanswered question counts as
 * wrong, pass or fail with the exam rule. The other modes are practice.
 */
export const THEORY_TESTS = ['exam', 'topic', 'fixed'] as const satisfies readonly TheoryMode[];
export const isTheoryTest = (mode: TheoryMode): boolean => (THEORY_TESTS as readonly TheoryMode[]).includes(mode);

/** Questions per session for each practice mode (tests always take THEORY_EXAM.questions). */
export const THEORY_SESSION_SIZE: Record<Exclude<TheoryMode, 'exam' | 'blitz'>, number> = {
  daily: 10,
  topic: THEORY_EXAM.questions,
  fixed: THEORY_EXAM.questions,
  missed: 20,
  unanswered: 20,
  favorites: 20,
};

export const BLITZ_SECONDS = 60;

// ─── Spaced repetition (Leitner boxes 1–5) ───────────────────────────────────────────────
/** Days until a card is due again, per box. Wrong answers go back to box 1 (due now). */
export const LEITNER_INTERVAL_DAYS = [0, 1, 3, 7, 16] as const;

export const nextBox = (box: number, correct: boolean): number => (correct ? Math.min(box + 1, 5) : 1);

export const dueAt = (box: number, from: Date = new Date()): Date =>
  new Date(from.getTime() + (LEITNER_INTERVAL_DAYS[Math.max(1, Math.min(5, box)) - 1] ?? 0) * 86_400_000);

/** A card in box 4 or 5 counts as mastered. */
export const isMastered = (box: number) => box >= 4;

// ─── XP and levels ───────────────────────────────────────────────────────────────────────
export const XP = {
  correct: 10,
  /** Extra when a question you had missed before is now right. */
  fixed: 5,
  examPerCorrect: 5,
  examPassed: 50,
  blitzPerCorrect: 5,
} as const;

/**
 * XP for one answer in a practice mode. A question only earns XP once per day, so repeating
 * the same card cannot farm XP. Mock exams and blitz pay at the end instead.
 */
export function answerXp(input: {
  correct: boolean;
  mode: TheoryMode;
  missedBefore: boolean;
  alreadyRewardedToday: boolean;
}): number {
  if (!input.correct || input.mode === 'exam' || input.mode === 'blitz' || input.alreadyRewardedToday) return 0;
  return XP.correct + (input.missedBefore ? XP.fixed : 0);
}

export const examXp = (correct: number, passed: boolean) => correct * XP.examPerCorrect + (passed ? XP.examPassed : 0);

export const blitzXp = (correct: number) => correct * XP.blitzPerCorrect;

/** Total XP needed to reach level n: 50·n·(n−1) → L2 = 100, L3 = 300, L4 = 600… */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export const levelForXp = (xp: number): number => {
  let level = 1;
  while (xpForLevel(level + 1) <= Math.max(0, xp)) level += 1;
  return level;
};

/** Progress inside the current level, 0–1. */
export const levelProgress = (xp: number) => {
  const level = levelForXp(xp);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  return { level, into: xp - from, needed: to - from, fraction: (xp - from) / (to - from) };
};

/** Road-themed title tiers for levels (copy lives in the locale files). */
export const LEVEL_TIERS = ['pedestrian', 'learner', 'copilot', 'driver', 'roadMaster'] as const;
export type LevelTier = (typeof LEVEL_TIERS)[number];

export const levelTier = (level: number): LevelTier => {
  if (level >= 12) return 'roadMaster';
  if (level >= 8) return 'driver';
  if (level >= 5) return 'copilot';
  if (level >= 3) return 'learner';
  return 'pedestrian';
};

// ─── Daily goal and streak ───────────────────────────────────────────────────────────────
export const DAILY_GOALS = [20, 50, 100, 150] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

const dayNumber = (isoDate: string) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86_400_000;
};

/**
 * Streak after today's XP. The streak counts days the goal was met; it grows once per day,
 * and resets to 1 when a day was missed.
 */
export function updateStreak(input: {
  current: number;
  lastGoalDate: string | null;
  today: string;
  todayXp: number;
  goal: number;
}): { current: number; lastGoalDate: string | null; reachedNow: boolean } {
  if (input.todayXp < input.goal || input.lastGoalDate === input.today) {
    return { current: input.current, lastGoalDate: input.lastGoalDate, reachedNow: false };
  }
  const consecutive = input.lastGoalDate !== null && dayNumber(input.today) - dayNumber(input.lastGoalDate) === 1;
  return { current: consecutive ? input.current + 1 : 1, lastGoalDate: input.today, reachedNow: true };
}

/** The streak shown today: it is lost once a whole day passes without meeting the goal. */
export const visibleStreak = (current: number, lastGoalDate: string | null, today: string) =>
  lastGoalDate !== null && dayNumber(today) - dayNumber(lastGoalDate) <= 1 ? current : 0;

// ─── Mock exam rule ──────────────────────────────────────────────────────────────────────
export const theoryExamPassed = (wrong: number, maxWrong: number = THEORY_EXAM.maxWrong) => wrong <= maxWrong;

// ─── Readiness for the theory exam ───────────────────────────────────────────────────────
/**
 * 0–100: 60% from mastered questions (box ≥ 4) over the bank, 40% from the last 3 mock exams.
 * "Ready" once the last 3 mock exams were all passed. An estimate, not a guarantee.
 */
export function theoryReadiness(input: { mastered: number; total: number; recentExams: readonly boolean[] }) {
  const mastery = input.total > 0 ? Math.min(1, input.mastered / input.total) : 0;
  const last3 = input.recentExams.slice(0, 3);
  const exams = last3.filter(Boolean).length / 3;
  const score = Math.round(60 * mastery + 40 * exams);
  return { score, ready: last3.length === 3 && last3.every(Boolean) };
}

// ─── Achievements ────────────────────────────────────────────────────────────────────────
export interface TheoryStats {
  answered: number;
  correct: number;
  streak: number;
  examsPassed: number;
  examPassStreak: number;
  perfectExam: boolean;
  blitzBest: number;
  mastered: number;
  level: number;
}

export const ACHIEVEMENTS = [
  { id: 'first_answer', test: (s: TheoryStats) => s.answered >= 1 },
  { id: 'correct_50', test: (s: TheoryStats) => s.correct >= 50 },
  { id: 'correct_250', test: (s: TheoryStats) => s.correct >= 250 },
  { id: 'correct_1000', test: (s: TheoryStats) => s.correct >= 1000 },
  { id: 'streak_3', test: (s: TheoryStats) => s.streak >= 3 },
  { id: 'streak_7', test: (s: TheoryStats) => s.streak >= 7 },
  { id: 'streak_30', test: (s: TheoryStats) => s.streak >= 30 },
  { id: 'exam_first_pass', test: (s: TheoryStats) => s.examsPassed >= 1 },
  { id: 'exam_three_in_row', test: (s: TheoryStats) => s.examPassStreak >= 3 },
  { id: 'exam_perfect', test: (s: TheoryStats) => s.perfectExam },
  { id: 'blitz_10', test: (s: TheoryStats) => s.blitzBest >= 10 },
  { id: 'mastered_100', test: (s: TheoryStats) => s.mastered >= 100 },
  { id: 'level_5', test: (s: TheoryStats) => s.level >= 5 },
] as const;

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id'];

/** Achievements newly earned by these stats, given the ones already unlocked. */
export const newAchievements = (stats: TheoryStats, unlocked: ReadonlySet<string>): AchievementId[] =>
  ACHIEVEMENTS.filter((a) => !unlocked.has(a.id) && a.test(stats)).map((a) => a.id);

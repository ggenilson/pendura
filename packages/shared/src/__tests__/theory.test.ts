import {
  answerXp,
  dueAt,
  examXp,
  isTheoryTest,
  levelForXp,
  levelProgress,
  levelTier,
  newAchievements,
  nextBox,
  THEORY_SESSION_SIZE,
  THEORY_EXAM,
  theoryExamPassed,
  theoryReadiness,
  updateStreak,
  visibleStreak,
  xpForLevel,
  type TheoryStats,
} from '../theory';

describe('spaced repetition', () => {
  it('moves up on correct, back to 1 on wrong', () => {
    expect(nextBox(1, true)).toBe(2);
    expect(nextBox(5, true)).toBe(5);
    expect(nextBox(4, false)).toBe(1);
  });

  it('schedules by box', () => {
    const now = new Date('2026-11-27T10:00:00Z');
    expect(dueAt(1, now).getTime()).toBe(now.getTime());
    expect(dueAt(3, now).toISOString()).toBe('2026-11-30T10:00:00.000Z');
    expect(dueAt(5, now).toISOString()).toBe('2026-12-13T10:00:00.000Z');
  });
});

describe('XP and levels', () => {
  it('pays practice answers once per day, never wrong ones', () => {
    expect(answerXp({ correct: true, mode: 'daily', missedBefore: false, alreadyRewardedToday: false })).toBe(10);
    expect(answerXp({ correct: true, mode: 'missed', missedBefore: true, alreadyRewardedToday: false })).toBe(15);
    expect(answerXp({ correct: true, mode: 'daily', missedBefore: false, alreadyRewardedToday: true })).toBe(0);
    expect(answerXp({ correct: false, mode: 'daily', missedBefore: false, alreadyRewardedToday: false })).toBe(0);
    expect(answerXp({ correct: true, mode: 'exam', missedBefore: false, alreadyRewardedToday: false })).toBe(0);
  });

  it('pays mock exams at the end', () => {
    expect(examXp(28, true)).toBe(190);
    expect(examXp(20, false)).toBe(100);
  });

  it('follows the 50·n·(n−1) curve', () => {
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(4)).toBe(600);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(650)).toBe(4);
    expect(levelProgress(200)).toEqual({ level: 2, into: 100, needed: 200, fraction: 0.5 });
  });

  it('names tiers', () => {
    expect(levelTier(1)).toBe('pedestrian');
    expect(levelTier(5)).toBe('copilot');
    expect(levelTier(12)).toBe('roadMaster');
  });
});

describe('streak', () => {
  const base = { goal: 50, todayXp: 60 };

  it('grows on consecutive days and resets after a gap', () => {
    expect(updateStreak({ ...base, current: 4, lastGoalDate: '2026-11-26', today: '2026-11-27' })).toEqual({
      current: 5,
      lastGoalDate: '2026-11-27',
      reachedNow: true,
    });
    expect(updateStreak({ ...base, current: 4, lastGoalDate: '2026-11-20', today: '2026-11-27' }).current).toBe(1);
  });

  it('counts once per day and only when the goal is met', () => {
    expect(updateStreak({ ...base, current: 5, lastGoalDate: '2026-11-27', today: '2026-11-27' }).reachedNow).toBe(false);
    expect(updateStreak({ goal: 50, todayXp: 40, current: 5, lastGoalDate: '2026-11-26', today: '2026-11-27' }).current).toBe(5);
  });

  it('is shown as 0 once a full day was missed', () => {
    expect(visibleStreak(5, '2026-11-26', '2026-11-27')).toBe(5);
    expect(visibleStreak(5, '2026-11-25', '2026-11-27')).toBe(0);
  });
});

describe('mock exam and readiness', () => {
  it('passes with at most 3 wrong', () => {
    expect(theoryExamPassed(3)).toBe(true);
    expect(theoryExamPassed(4)).toBe(false);
  });

  it('is ready after 3 passes in a row', () => {
    expect(theoryReadiness({ mastered: 0, total: 100, recentExams: [] })).toEqual({ score: 0, ready: false });
    expect(theoryReadiness({ mastered: 50, total: 100, recentExams: [true, true, true] })).toEqual({ score: 70, ready: true });
    expect(theoryReadiness({ mastered: 100, total: 100, recentExams: [true, false, true] }).ready).toBe(false);
  });
});

describe('achievements', () => {
  const stats: TheoryStats = {
    answered: 60,
    correct: 55,
    streak: 3,
    examsPassed: 1,
    examPassStreak: 1,
    perfectExam: false,
    blitzBest: 4,
    mastered: 10,
    level: 3,
  };

  it('returns only new ones', () => {
    expect(newAchievements(stats, new Set(['first_answer']))).toEqual(['correct_50', 'streak_3', 'exam_first_pass']);
  });
});

describe('theory tests', () => {
  it('mock exam, topic and fixed tests use the exam format', () => {
    expect(THEORY_EXAM).toMatchObject({ questions: 30, minutes: 30 });
    for (const mode of ['exam', 'topic', 'fixed'] as const) expect(isTheoryTest(mode)).toBe(true);
    expect(THEORY_SESSION_SIZE.topic).toBe(30);
    expect(THEORY_SESSION_SIZE.fixed).toBe(30);
  });
  it('practice modes are not tests', () => {
    for (const mode of ['daily', 'missed', 'unanswered', 'favorites', 'blitz'] as const) expect(isTheoryTest(mode)).toBe(false);
  });
});

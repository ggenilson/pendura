import {
  ACHIEVEMENTS,
  answerXp,
  blitzXp,
  dueAt,
  examXp,
  isMastered,
  isTheoryTest,
  levelForXp,
  localToday,
  newAchievements,
  nextBox,
  THEORY_EXAM,
  THEORY_SESSION_SIZE,
  theoryExamPassed,
  theoryReadiness,
  updateStreak,
  visibleStreak,
  type AchievementId,
  type TheoryMode,
} from '@pendura/shared';

import { fixedTests, questionsInTopic, THEORY_QUESTIONS, THEORY_TOPICS, theoryQuestion } from '@/content/theory';
import { db, transaction } from '@/lib/db';
import { newId } from '@/lib/ids';
import type {
  AnswerResult,
  FeedbackMode,
  SessionOutcome,
  TheoryAnswer,
  TheoryCard,
  TheoryOverview,
  TheoryProfile,
  TheorySession,
} from '@/models/theory';

interface ProfileRow {
  xp: number;
  daily_goal: number;
  current_streak: number;
  longest_streak: number;
  last_goal_date: string | null;
  feedback: FeedbackMode;
}

interface CardRow {
  question_id: string;
  box: number;
  due_at: number;
  seen: number;
  correct: number;
  favorite: number;
  last_rewarded_day: string | null;
}

interface SessionRow {
  id: string;
  mode: TheoryMode;
  topic: string | null;
  fixed_test: number | null;
  question_ids: string;
  started_at: string;
  finished_at: string | null;
  correct: number;
  wrong: number;
  passed: number | null;
  xp: number;
}

const toProfile = (row: ProfileRow): TheoryProfile => ({
  xp: row.xp,
  dailyGoal: row.daily_goal,
  currentStreak: row.current_streak,
  longestStreak: row.longest_streak,
  lastGoalDate: row.last_goal_date,
  feedback: row.feedback,
});

const toCard = (row: CardRow): TheoryCard => ({
  questionId: row.question_id,
  box: row.box,
  dueAt: row.due_at,
  seen: row.seen,
  correct: row.correct,
  favorite: Boolean(row.favorite),
});

const toSession = (row: SessionRow): TheorySession => ({
  id: row.id,
  mode: row.mode,
  topic: row.topic,
  fixedTest: row.fixed_test,
  questionIds: JSON.parse(row.question_ids) as string[],
  startedAt: row.started_at,
  finishedAt: row.finished_at,
  correct: row.correct,
  wrong: row.wrong,
  passed: row.passed === null ? null : Boolean(row.passed),
  xp: row.xp,
});

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
};

/** "Missed" = answered wrong more often than right, and not yet mastered again. */
const isMissed = (card: TheoryCard) => card.seen > card.correct && !isMastered(card.box);

async function profile(): Promise<TheoryProfile> {
  const row = await db().getFirstAsync<ProfileRow>('SELECT * FROM theory_profile WHERE id = 1');
  return toProfile(row ?? { xp: 0, daily_goal: 50, current_streak: 0, longest_streak: 0, last_goal_date: null, feedback: 'instant' });
}

async function cards(): Promise<Map<string, TheoryCard>> {
  const rows = await db().getAllAsync<CardRow>('SELECT * FROM theory_cards');
  return new Map(rows.map((r) => [r.question_id, toCard(r)]));
}

/** Picks the questions for a new session. */
function pickQuestions(
  mode: TheoryMode,
  cardMap: Map<string, TheoryCard>,
  options: { topic?: string; fixedTest?: number },
): string[] {
  const all = THEORY_QUESTIONS.map((q) => q.id);
  const now = Date.now();
  const seen = (id: string) => (cardMap.get(id)?.seen ?? 0) > 0;

  switch (mode) {
    case 'exam':
      return shuffle(all).slice(0, THEORY_EXAM.questions);
    case 'blitz':
      return shuffle(all).slice(0, 60);
    case 'fixed':
      return fixedTests()[options.fixedTest ?? 0] ?? [];
    case 'topic': {
      // New questions first, then the weakest. A test is always 30 questions: a topic with
      // fewer is completed from the rest of the bank, unseen and weak questions first.
      const byNeed = (ids: string[]) => [
        ...shuffle(ids.filter((id) => !seen(id))),
        ...shuffle(ids.filter((id) => seen(id))).sort((a, b) => (cardMap.get(a)?.box ?? 1) - (cardMap.get(b)?.box ?? 1)),
      ];
      const ids = questionsInTopic(options.topic ?? '').map((q) => q.id);
      const inTopic = new Set(ids);
      return [...byNeed(ids), ...byNeed(all.filter((id) => !inTopic.has(id)))].slice(0, THEORY_SESSION_SIZE.topic);
    }
    case 'missed':
      return shuffle(all.filter((id) => cardMap.has(id) && isMissed(cardMap.get(id)!))).slice(0, THEORY_SESSION_SIZE.missed);
    case 'unanswered':
      return shuffle(all.filter((id) => !seen(id))).slice(0, THEORY_SESSION_SIZE.unanswered);
    case 'favorites':
      return shuffle(all.filter((id) => cardMap.get(id)?.favorite)).slice(0, THEORY_SESSION_SIZE.favorites);
    case 'daily':
    default: {
      // Due reviews first (spaced repetition), then new questions, then anything.
      const due = shuffle(all.filter((id) => seen(id) && (cardMap.get(id)?.dueAt ?? 0) <= now));
      const fresh = shuffle(all.filter((id) => !seen(id)));
      const rest = shuffle(all.filter((id) => !due.includes(id) && !fresh.includes(id)));
      return [...due, ...fresh, ...rest].slice(0, THEORY_SESSION_SIZE.daily);
    }
  }
}

async function unlockedAchievements(): Promise<Map<string, string>> {
  const rows = await db().getAllAsync<{ id: string; unlocked_at: string }>('SELECT * FROM theory_achievements');
  return new Map(rows.map((r) => [r.id, r.unlocked_at]));
}

export const theoryRepository = {
  profile,

  overview: async (): Promise<TheoryOverview> => {
    const database = db();
    const today = localToday();
    const [p, cardMap, sessions, unlocked, todayRow, weekRow] = await Promise.all([
      profile(),
      cards(),
      database.getAllAsync<SessionRow>('SELECT * FROM theory_sessions WHERE finished_at IS NOT NULL ORDER BY started_at DESC'),
      unlockedAchievements(),
      database.getFirstAsync<{ xp: number }>('SELECT xp FROM theory_daily_xp WHERE day = ?', today),
      database.getFirstAsync<{ xp: number }>("SELECT COALESCE(SUM(xp), 0) AS xp FROM theory_daily_xp WHERE day >= date('now', 'localtime', 'weekday 1', '-7 days')"),
    ]);
    const bank = new Set(THEORY_QUESTIONS.map((q) => q.id));
    const list = [...cardMap.values()].filter((c) => bank.has(c.questionId));
    const mastered = list.filter((c) => isMastered(c.box)).length;
    const finished = sessions.map(toSession);
    const exams = finished.filter((s) => s.mode === 'exam');
    const fixed = fixedTests();

    return {
      profile: p,
      todayXp: todayRow?.xp ?? 0,
      streak: visibleStreak(p.currentStreak, p.lastGoalDate, today),
      total: bank.size,
      answered: list.filter((c) => c.seen > 0).length,
      mastered,
      missed: list.filter(isMissed).length,
      favorites: list.filter((c) => c.favorite).length,
      dueNow: list.filter((c) => c.seen > 0 && c.dueAt <= Date.now()).length,
      readiness: theoryReadiness({ mastered, total: bank.size, recentExams: exams.map((e) => Boolean(e.passed)) }),
      topics: THEORY_TOPICS.map((topic) => {
        const ids = questionsInTopic(topic).map((q) => q.id);
        return {
          topic,
          total: ids.length,
          answered: ids.filter((id) => (cardMap.get(id)?.seen ?? 0) > 0).length,
          mastered: ids.filter((id) => isMastered(cardMap.get(id)?.box ?? 1)).length,
        };
      }).filter((t) => t.total > 0),
      fixedTests: fixed.map((ids, index) => {
        const attempts = finished.filter((s) => s.mode === 'fixed' && s.fixedTest === index);
        const best = attempts.length ? Math.max(...attempts.map((s) => s.correct)) : null;
        return { index, size: ids.length, best, passed: best !== null && ids.length - best <= THEORY_EXAM.maxWrong };
      }),
      recentExams: exams.slice(0, 8),
      achievements: ACHIEVEMENTS.map((a) => ({ id: a.id, unlockedAt: unlocked.get(a.id) ?? null })),
      weekXp: weekRow?.xp ?? 0,
    };
  },

  start: async (mode: TheoryMode, options: { topic?: string; fixedTest?: number } = {}): Promise<TheorySession> => {
    const questionIds = pickQuestions(mode, await cards(), options);
    const id = newId();
    const startedAt = new Date().toISOString();
    await db().runAsync(
      'INSERT INTO theory_sessions (id, mode, topic, fixed_test, question_ids, started_at) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      mode,
      options.topic ?? null,
      options.fixedTest ?? null,
      JSON.stringify(questionIds),
      startedAt,
    );
    return { id, mode, topic: options.topic ?? null, fixedTest: options.fixedTest ?? null, questionIds, startedAt, finishedAt: null, correct: 0, wrong: 0, passed: null, xp: 0 };
  },

  session: async (id: string): Promise<TheorySession | null> => {
    const row = await db().getFirstAsync<SessionRow>('SELECT * FROM theory_sessions WHERE id = ?', id);
    return row ? toSession(row) : null;
  },

  answers: async (sessionId: string): Promise<TheoryAnswer[]> => {
    const rows = await db().getAllAsync<{ question_id: string; chosen: string; correct: number }>(
      'SELECT question_id, chosen, correct FROM theory_answers WHERE session_id = ? ORDER BY created_at',
      sessionId,
    );
    return rows.map((r) => ({ questionId: r.question_id, chosen: r.chosen, correct: Boolean(r.correct) }));
  },

  /** Scores one answer: spaced repetition, XP (once per question per day) and the daily log. */
  answer: async (session: TheorySession, questionId: string, chosen: string): Promise<AnswerResult> => {
    const question = theoryQuestion(questionId);
    if (!question) throw new Error('Unknown question');
    const correct = chosen === question.answer;
    const today = localToday();
    let xp = 0;

    await transaction(async (tx) => {
      // One answer per question per session: a retap never scores twice.
      const existing = await tx.getFirstAsync('SELECT 1 FROM theory_answers WHERE session_id = ? AND question_id = ?', session.id, questionId);
      if (existing) return;

      const card = await tx.getFirstAsync<CardRow>('SELECT * FROM theory_cards WHERE question_id = ?', questionId);
      const box = nextBox(card?.box ?? 1, correct);
      xp = answerXp({
        correct,
        mode: session.mode,
        missedBefore: Boolean(card && card.seen > card.correct),
        alreadyRewardedToday: card?.last_rewarded_day === today,
      });
      await tx.runAsync(
        `INSERT INTO theory_cards (question_id, box, due_at, seen, correct, last_answered_at, last_rewarded_day)
         VALUES (?, ?, ?, 1, ?, ?, ?)
         ON CONFLICT(question_id) DO UPDATE SET box = excluded.box, due_at = excluded.due_at, seen = seen + 1,
           correct = correct + excluded.correct, last_answered_at = excluded.last_answered_at,
           last_rewarded_day = COALESCE(excluded.last_rewarded_day, last_rewarded_day)`,
        questionId,
        box,
        dueAt(box).getTime(),
        correct ? 1 : 0,
        Date.now(),
        xp > 0 ? today : null,
      );
      await tx.runAsync(
        'INSERT INTO theory_answers (session_id, question_id, chosen, correct, xp, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        session.id,
        questionId,
        chosen,
        correct ? 1 : 0,
        xp,
        new Date().toISOString(),
      );
      if (xp > 0) {
        await tx.runAsync(
          'INSERT INTO theory_daily_xp (day, xp) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET xp = xp + excluded.xp',
          today,
          xp,
        );
        await tx.runAsync('UPDATE theory_profile SET xp = xp + ? WHERE id = 1', xp);
      }
    });
    return { correct, answer: question.answer, xp };
  },

  /** Closes the session: totals, end-of-session XP, streak and achievements. */
  finish: async (sessionId: string): Promise<SessionOutcome> => {
    const session = await theoryRepository.session(sessionId);
    if (!session) throw new Error('Session not found');
    const answers = await theoryRepository.answers(sessionId);
    const before = await profile();
    const today = localToday();

    if (session.finishedAt) {
      return { session, answers, xpBefore: before.xp - session.xp, xpAfter: before.xp, streakReached: false, streak: before.currentStreak, newAchievements: [] };
    }

    const correct = answers.filter((a) => a.correct).length;
    // In a test (mock exam, topic, fixed) an unanswered question counts as wrong.
    const test = isTheoryTest(session.mode);
    const wrong = test ? session.questionIds.length - correct : answers.length - correct;
    const passed = test ? theoryExamPassed(wrong) : null;
    const answerXpTotal = answers.length ? (await db().getFirstAsync<{ xp: number }>('SELECT COALESCE(SUM(xp), 0) AS xp FROM theory_answers WHERE session_id = ?', sessionId))?.xp ?? 0 : 0;
    const endXp = session.mode === 'exam' ? examXp(correct, Boolean(passed)) : session.mode === 'blitz' ? blitzXp(correct) : 0;

    let streakReached = false;
    let streak = before.currentStreak;
    await transaction(async (tx) => {
      if (endXp > 0) {
        await tx.runAsync('INSERT INTO theory_daily_xp (day, xp) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET xp = xp + excluded.xp', today, endXp);
        await tx.runAsync('UPDATE theory_profile SET xp = xp + ? WHERE id = 1', endXp);
      }
      await tx.runAsync(
        'UPDATE theory_sessions SET finished_at = ?, correct = ?, wrong = ?, passed = ?, xp = ? WHERE id = ?',
        new Date().toISOString(),
        correct,
        wrong,
        passed === null ? null : passed ? 1 : 0,
        answerXpTotal + endXp,
        sessionId,
      );
      const todayXp = (await tx.getFirstAsync<{ xp: number }>('SELECT xp FROM theory_daily_xp WHERE day = ?', today))?.xp ?? 0;
      const next = updateStreak({ current: before.currentStreak, lastGoalDate: before.lastGoalDate, today, todayXp, goal: before.dailyGoal });
      streakReached = next.reachedNow;
      streak = next.current;
      if (next.reachedNow) {
        await tx.runAsync(
          'UPDATE theory_profile SET current_streak = ?, longest_streak = MAX(longest_streak, ?), last_goal_date = ? WHERE id = 1',
          next.current,
          next.current,
          next.lastGoalDate,
        );
      }
    });

    // Achievements from the new totals.
    const after = await profile();
    const totals = await db().getFirstAsync<{ answered: number; correct: number }>(
      'SELECT COALESCE(SUM(seen), 0) AS answered, COALESCE(SUM(correct), 0) AS correct FROM theory_cards',
    );
    const examRows = await db().getAllAsync<{ passed: number; wrong: number }>(
      "SELECT passed, wrong FROM theory_sessions WHERE mode = 'exam' AND finished_at IS NOT NULL ORDER BY started_at DESC",
    );
    let examPassStreak = 0;
    for (const e of examRows) {
      if (!e.passed) break;
      examPassStreak += 1;
    }
    const blitzBest = (await db().getFirstAsync<{ best: number }>("SELECT COALESCE(MAX(correct), 0) AS best FROM theory_sessions WHERE mode = 'blitz'"))?.best ?? 0;
    const masteredCount = (await db().getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM theory_cards WHERE box >= 4'))?.n ?? 0;
    const unlocked = await unlockedAchievements();
    const earned: AchievementId[] = newAchievements(
      {
        answered: totals?.answered ?? 0,
        correct: totals?.correct ?? 0,
        streak: after.currentStreak,
        examsPassed: examRows.filter((e) => e.passed).length,
        examPassStreak,
        perfectExam: examRows.some((e) => e.passed && e.wrong === 0),
        blitzBest,
        mastered: masteredCount,
        level: levelForXp(after.xp),
      },
      new Set(unlocked.keys()),
    );
    for (const id of earned) {
      await db().runAsync('INSERT OR IGNORE INTO theory_achievements (id, unlocked_at) VALUES (?, ?)', id, new Date().toISOString());
    }

    const finished = await theoryRepository.session(sessionId);
    return {
      session: finished ?? session,
      answers,
      xpBefore: before.xp,
      xpAfter: after.xp,
      streakReached,
      streak,
      newAchievements: earned,
    };
  },

  toggleFavorite: async (questionId: string) => {
    await db().runAsync(
      `INSERT INTO theory_cards (question_id, favorite) VALUES (?, 1)
       ON CONFLICT(question_id) DO UPDATE SET favorite = 1 - favorite`,
      questionId,
    );
  },

  isFavorite: async (questionId: string) =>
    Boolean((await db().getFirstAsync<{ favorite: number }>('SELECT favorite FROM theory_cards WHERE question_id = ?', questionId))?.favorite),

  setDailyGoal: async (goal: number) => {
    await db().runAsync('UPDATE theory_profile SET daily_goal = ? WHERE id = 1', goal);
  },

  setFeedback: async (feedback: FeedbackMode) => {
    await db().runAsync('UPDATE theory_profile SET feedback = ? WHERE id = 1', feedback);
  },
};

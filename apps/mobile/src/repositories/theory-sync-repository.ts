import {
  mergeAchievements,
  mergeCard,
  mergeDailyXp,
  mergeProfile,
  type SyncCard,
  type SyncProfile,
} from '@pendura/shared';

import { db, transaction } from '@/lib/db';
import { supabase } from '@/lib/supabase';

/**
 * Syncs theory progress with Supabase (offline-first: the device is always usable, the server is a
 * backup that follows the learner between devices). Merge rules live in @pendura/shared.
 * Question content is NOT synced: it ships inside the app.
 */
const PAGE = 1000;
const CHUNK = 400;

const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());
const ms = (value: string | null) => (value === null ? null : new Date(value).getTime());
const chunks = <T,>(items: T[], size = CHUNK) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

async function fetchAll<T>(table: string, userId: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase!.from(table).select('*').eq('user_id', userId).range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return out;
  }
}

async function upsert(table: string, rows: object[], onConflict: string) {
  for (const part of chunks(rows)) {
    const { error } = await supabase!.from(table).upsert(part, { onConflict });
    if (error) throw error;
  }
}

interface RemoteCard {
  question_id: string; box: number; due_at: string; seen: number; correct: number; favorite: boolean;
  last_answered_at: string | null; last_rewarded_day: string | null;
}
interface LocalCard {
  question_id: string; box: number; due_at: number; seen: number; correct: number; favorite: number;
  last_answered_at: number | null; last_rewarded_day: string | null;
}
interface RemoteProfile {
  xp: number; daily_goal: number; current_streak: number; longest_streak: number; last_goal_date: string | null; feedback: 'instant' | 'end';
}
interface SessionRow {
  id: string; mode: string; topic: string | null; fixed_test: number | null; question_ids: string; started_at: string;
  finished_at: string | null; correct: number; wrong: number; passed: number | null; xp: number;
}
interface RemoteSession extends Omit<SessionRow, 'question_ids' | 'passed'> {
  question_ids: string[]; passed: boolean | null;
}
interface AnswerRow { session_id: string; question_id: string; chosen: string; correct: number; xp: number; created_at: string }
interface RemoteAnswer extends Omit<AnswerRow, 'correct'> { correct: boolean }

const localCard = (r: LocalCard): SyncCard => ({
  questionId: r.question_id, box: r.box, dueAt: r.due_at, seen: r.seen, correct: r.correct, favorite: Boolean(r.favorite),
  lastAnsweredAt: r.last_answered_at, lastRewardedDay: r.last_rewarded_day,
});
const remoteCard = (r: RemoteCard): SyncCard => ({
  questionId: r.question_id, box: r.box, dueAt: new Date(r.due_at).getTime(), seen: r.seen, correct: r.correct, favorite: r.favorite,
  lastAnsweredAt: ms(r.last_answered_at), lastRewardedDay: r.last_rewarded_day,
});
const cardKey = (c: SyncCard) => JSON.stringify([c.box, c.dueAt, c.seen, c.correct, c.favorite, c.lastAnsweredAt, c.lastRewardedDay]);

let running: Promise<'synced' | 'skipped'> | null = null;

/** One sync at a time; resolves 'skipped' when there is no backend or nobody is signed in. */
export function syncTheory(): Promise<'synced' | 'skipped'> {
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

async function run(): Promise<'synced' | 'skipped'> {
  if (!supabase) return 'skipped';
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 'skipped';
  const database = db();

  // ── Pull ─────────────────────────────────────────────────────────────────────────────────
  const [rCards, rProfileRows, rDaily, rAch, rSessions] = await Promise.all([
    fetchAll<RemoteCard>('theory_cards', userId),
    fetchAll<RemoteProfile>('theory_profiles', userId),
    fetchAll<{ day: string; xp: number }>('theory_daily_xp', userId),
    fetchAll<{ achievement_id: string; unlocked_at: string }>('theory_achievements', userId),
    fetchAll<RemoteSession>('theory_sessions', userId),
  ]);

  const lCards = await database.getAllAsync<LocalCard>('SELECT * FROM theory_cards');
  const lProfile = (await database.getFirstAsync<{ xp: number; daily_goal: number; current_streak: number; longest_streak: number; last_goal_date: string | null; feedback: 'instant' | 'end' }>('SELECT * FROM theory_profile WHERE id = 1'))!;
  const lDaily = await database.getAllAsync<{ day: string; xp: number }>('SELECT * FROM theory_daily_xp');
  const lAch = await database.getAllAsync<{ id: string; unlocked_at: string }>('SELECT * FROM theory_achievements');
  const lSessions = await database.getAllAsync<SessionRow>('SELECT * FROM theory_sessions');

  // ── Merge ────────────────────────────────────────────────────────────────────────────────
  const localMap = new Map(lCards.map((r) => [r.question_id, localCard(r)]));
  const remoteMap = new Map(rCards.map((r) => [r.question_id, remoteCard(r)]));
  const mergedCards = new Map<string, SyncCard>();
  for (const id of new Set([...localMap.keys(), ...remoteMap.keys()])) mergedCards.set(id, mergeCard(localMap.get(id), remoteMap.get(id)));

  const asProfile = (p: { xp: number; daily_goal: number; current_streak: number; longest_streak: number; last_goal_date: string | null; feedback: 'instant' | 'end' }): SyncProfile => ({
    xp: p.xp, dailyGoal: p.daily_goal, currentStreak: p.current_streak, longestStreak: p.longest_streak, lastGoalDate: p.last_goal_date, feedback: p.feedback,
  });
  const remoteProfile = rProfileRows[0];
  const mergedProfile = remoteProfile ? mergeProfile(asProfile(lProfile), asProfile(remoteProfile)) : asProfile(lProfile);
  const mergedDaily = mergeDailyXp(Object.fromEntries(lDaily.map((d) => [d.day, d.xp])), Object.fromEntries(rDaily.map((d) => [d.day, d.xp])));
  const mergedAch = mergeAchievements(Object.fromEntries(lAch.map((a) => [a.id, a.unlocked_at])), Object.fromEntries(rAch.map((a) => [a.achievement_id, a.unlocked_at])));

  // Sessions are append-only: bring over the ones this device does not have yet, with their answers.
  const localIds = new Set(lSessions.map((s) => s.id));
  const newSessions = rSessions.filter((s) => !localIds.has(s.id));
  const newAnswers: RemoteAnswer[] = [];
  for (const ids of chunks(newSessions.map((s) => s.id), 40)) {
    const { data: rows, error } = await supabase.from('theory_answers').select('*').eq('user_id', userId).in('session_id', ids);
    if (error) throw error;
    newAnswers.push(...((rows ?? []) as RemoteAnswer[]));
  }

  await transaction(async (tx) => {
    for (const c of mergedCards.values()) {
      await tx.runAsync(
        `INSERT INTO theory_cards (question_id, box, due_at, seen, correct, favorite, last_answered_at, last_rewarded_day) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(question_id) DO UPDATE SET box = excluded.box, due_at = excluded.due_at, seen = excluded.seen, correct = excluded.correct,
           favorite = excluded.favorite, last_answered_at = excluded.last_answered_at, last_rewarded_day = excluded.last_rewarded_day`,
        c.questionId, c.box, c.dueAt, c.seen, c.correct, c.favorite ? 1 : 0, c.lastAnsweredAt, c.lastRewardedDay,
      );
    }
    await tx.runAsync(
      'UPDATE theory_profile SET xp = ?, daily_goal = ?, current_streak = ?, longest_streak = ?, last_goal_date = ?, feedback = ? WHERE id = 1',
      mergedProfile.xp, mergedProfile.dailyGoal, mergedProfile.currentStreak, mergedProfile.longestStreak, mergedProfile.lastGoalDate, mergedProfile.feedback,
    );
    for (const [day, xp] of Object.entries(mergedDaily)) {
      await tx.runAsync('INSERT INTO theory_daily_xp (day, xp) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET xp = excluded.xp', day, xp);
    }
    for (const [id, at] of Object.entries(mergedAch)) {
      await tx.runAsync('INSERT INTO theory_achievements (id, unlocked_at) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET unlocked_at = excluded.unlocked_at', id, at);
    }
    for (const s of newSessions) {
      await tx.runAsync(
        'INSERT OR IGNORE INTO theory_sessions (id, mode, topic, fixed_test, question_ids, started_at, finished_at, correct, wrong, passed, xp, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        s.id, s.mode, s.topic, s.fixed_test, JSON.stringify(s.question_ids), s.started_at, s.finished_at, s.correct, s.wrong, s.passed === null ? null : s.passed ? 1 : 0, s.xp, new Date().toISOString(),
      );
    }
    for (const a of newAnswers) {
      await tx.runAsync('INSERT OR IGNORE INTO theory_answers (session_id, question_id, chosen, correct, xp, created_at) VALUES (?, ?, ?, ?, ?, ?)', a.session_id, a.question_id, a.chosen, a.correct ? 1 : 0, a.xp, a.created_at);
    }
  });

  // ── Push ─────────────────────────────────────────────────────────────────────────────────
  const changedCards = [...mergedCards.values()].filter((c) => {
    const remote = remoteMap.get(c.questionId);
    return !remote || cardKey(remote) !== cardKey(c);
  });
  // The profile row must exist before anything that references it is written.
  await upsert('theory_profiles', [{
    user_id: userId, xp: mergedProfile.xp, daily_goal: mergedProfile.dailyGoal, current_streak: mergedProfile.currentStreak,
    longest_streak: mergedProfile.longestStreak, last_goal_date: mergedProfile.lastGoalDate, feedback: mergedProfile.feedback,
  }], 'user_id');
  await upsert('theory_cards', changedCards.map((c) => ({
    user_id: userId, question_id: c.questionId, box: c.box, due_at: iso(c.dueAt), seen: c.seen, correct: c.correct,
    favorite: c.favorite, last_answered_at: iso(c.lastAnsweredAt), last_rewarded_day: c.lastRewardedDay,
  })), 'user_id,question_id');
  await upsert('theory_daily_xp', Object.entries(mergedDaily).map(([day, xp]) => ({ user_id: userId, day, xp })), 'user_id,day');
  await upsert('theory_achievements', Object.entries(mergedAch).map(([achievement_id, unlocked_at]) => ({ user_id: userId, achievement_id, unlocked_at })), 'user_id,achievement_id');

  const unsynced = await database.getAllAsync<SessionRow>('SELECT * FROM theory_sessions WHERE synced_at IS NULL AND finished_at IS NOT NULL');
  if (unsynced.length) {
    await upsert('theory_sessions', unsynced.map((s) => ({
      user_id: userId, id: s.id, mode: s.mode, topic: s.topic, fixed_test: s.fixed_test, question_ids: JSON.parse(s.question_ids) as string[],
      started_at: s.started_at, finished_at: s.finished_at, correct: s.correct, wrong: s.wrong, passed: s.passed === null ? null : Boolean(s.passed), xp: s.xp,
    })), 'user_id,id');
    for (const part of chunks(unsynced.map((s) => s.id), 40)) {
      const marks = part.map(() => '?').join(',');
      const answers = await database.getAllAsync<AnswerRow>(`SELECT * FROM theory_answers WHERE session_id IN (${marks})`, ...part);
      await upsert('theory_answers', answers.map((a) => ({
        user_id: userId, session_id: a.session_id, question_id: a.question_id, chosen: a.chosen, correct: Boolean(a.correct), xp: a.xp, created_at: a.created_at,
      })), 'user_id,session_id,question_id');
      await database.runAsync(`UPDATE theory_sessions SET synced_at = ? WHERE id IN (${marks})`, new Date().toISOString(), ...part);
    }
  }
  return 'synced';
}

/**
 * Merging theory progress between this device and the server (PENDURA.md §4.13). Pure functions:
 * the same rules run in the app and in tests. Two devices of one learner converge on the same
 * result whichever side merges first, and merging never loses answered questions or XP.
 */

export interface SyncCard {
  questionId: string;
  box: number;
  dueAt: number;
  seen: number;
  correct: number;
  favorite: boolean;
  lastAnsweredAt: number | null;
  lastRewardedDay: string | null;
}

/** The card with the later answer wins (it carries the newest box and due date). */
export function mergeCard(a: SyncCard | undefined, b: SyncCard | undefined): SyncCard {
  if (!a) return b!;
  if (!b) return a;
  const at = (c: SyncCard) => c.lastAnsweredAt ?? 0;
  if (at(a) === at(b)) {
    // Same moment: keep the more complete history and any favourite.
    const base = a.seen >= b.seen ? a : b;
    return { ...base, favorite: a.favorite || b.favorite };
  }
  const winner = at(a) > at(b) ? a : b;
  const loser = winner === a ? b : a;
  return {
    ...winner,
    // Counters never go backwards, even if the older side saw more.
    seen: Math.max(winner.seen, loser.seen),
    correct: Math.min(Math.max(winner.correct, loser.correct), Math.max(winner.seen, loser.seen)),
    lastRewardedDay: [winner.lastRewardedDay, loser.lastRewardedDay].filter(Boolean).sort().at(-1) ?? null,
  };
}

export interface SyncProfile {
  xp: number;
  dailyGoal: number;
  currentStreak: number;
  longestStreak: number;
  lastGoalDate: string | null;
  feedback: 'instant' | 'end';
}

/** XP and settings follow the more active side; the streak follows the most recent goal day. */
export function mergeProfile(a: SyncProfile, b: SyncProfile): SyncProfile {
  const active = a.xp >= b.xp ? a : b;
  const day = (p: SyncProfile) => p.lastGoalDate ?? '';
  const streakSide = day(a) > day(b) ? a : day(b) > day(a) ? b : a.currentStreak >= b.currentStreak ? a : b;
  return {
    xp: Math.max(a.xp, b.xp),
    dailyGoal: active.dailyGoal,
    feedback: active.feedback,
    currentStreak: streakSide.currentStreak,
    lastGoalDate: streakSide.lastGoalDate,
    longestStreak: Math.max(a.longestStreak, b.longestStreak, streakSide.currentStreak),
  };
}

/** Daily XP per day: the larger value wins (XP only ever grows within a day). */
export function mergeDailyXp(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [day, xp] of Object.entries(b)) out[day] = Math.max(out[day] ?? 0, xp);
  return out;
}

/** Earliest unlock time per achievement. */
export function mergeAchievements(a: Record<string, string>, b: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...a };
  for (const [id, at] of Object.entries(b)) out[id] = out[id] && out[id]! < at ? out[id]! : at;
  return out;
}

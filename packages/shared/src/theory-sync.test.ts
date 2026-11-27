import { mergeAchievements, mergeCard, mergeDailyXp, mergeProfile, type SyncCard, type SyncProfile } from './theory-sync';

const card = (over: Partial<SyncCard> = {}): SyncCard => ({
  questionId: 'q1', box: 2, dueAt: 1000, seen: 2, correct: 1, favorite: false, lastAnsweredAt: 100, lastRewardedDay: null, ...over,
});
const profile = (over: Partial<SyncProfile> = {}): SyncProfile => ({
  xp: 100, dailyGoal: 50, currentStreak: 1, longestStreak: 1, lastGoalDate: '2026-11-26', feedback: 'instant', ...over,
});

describe('mergeCard', () => {
  it('takes the card answered later, in either direction', () => {
    const older = card({ box: 1, lastAnsweredAt: 100 });
    const newer = card({ box: 4, seen: 5, correct: 4, lastAnsweredAt: 200 });
    expect(mergeCard(older, newer).box).toBe(4);
    expect(mergeCard(newer, older).box).toBe(4);
  });
  it('keeps either side when the other has none', () => {
    expect(mergeCard(undefined, card())).toEqual(card());
    expect(mergeCard(card(), undefined)).toEqual(card());
  });
  it('never lowers the counters and keeps correct <= seen', () => {
    const merged = mergeCard(card({ seen: 8, correct: 6, lastAnsweredAt: 100 }), card({ seen: 3, correct: 3, lastAnsweredAt: 200 }));
    expect(merged.seen).toBe(8);
    expect(merged.correct).toBeLessThanOrEqual(merged.seen);
  });
  it('keeps a favourite when answered at the same moment', () => {
    expect(mergeCard(card({ favorite: true }), card()).favorite).toBe(true);
  });
  it('keeps the latest rewarded day so XP cannot be farmed twice', () => {
    const merged = mergeCard(card({ lastRewardedDay: '2026-11-25', lastAnsweredAt: 300 }), card({ lastRewardedDay: '2026-11-27', lastAnsweredAt: 100 }));
    expect(merged.lastRewardedDay).toBe('2026-11-27');
  });
});

describe('mergeProfile', () => {
  it('keeps the highest XP and follows the most recent goal day for the streak', () => {
    const merged = mergeProfile(profile({ xp: 300, currentStreak: 2, lastGoalDate: '2026-11-25' }), profile({ xp: 120, currentStreak: 5, lastGoalDate: '2026-11-27', longestStreak: 5 }));
    expect(merged.xp).toBe(300);
    expect(merged.currentStreak).toBe(5);
    expect(merged.lastGoalDate).toBe('2026-11-27');
    expect(merged.longestStreak).toBe(5);
  });
  it('is symmetric', () => {
    const a = profile({ xp: 300, dailyGoal: 100 });
    const b = profile({ xp: 120, currentStreak: 3, lastGoalDate: '2026-11-27' });
    expect(mergeProfile(a, b)).toEqual(mergeProfile(b, a));
  });
});

describe('daily XP and achievements', () => {
  it('takes the larger XP per day', () => {
    expect(mergeDailyXp({ '2026-11-26': 30, '2026-11-27': 10 }, { '2026-11-27': 40, '2026-11-28': 5 })).toEqual({ '2026-11-26': 30, '2026-11-27': 40, '2026-11-28': 5 });
  });
  it('keeps the earliest unlock', () => {
    expect(mergeAchievements({ a: '2026-11-27T10:00:00Z' }, { a: '2026-11-26T10:00:00Z', b: '2026-11-27T09:00:00Z' })).toEqual({
      a: '2026-11-26T10:00:00Z',
      b: '2026-11-27T09:00:00Z',
    });
  });
});

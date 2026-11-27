import { STAGE_COUNT, type MockExamTally } from './domain';

/**
 * Readiness (spec 4.7): a 0–100 estimate, never a guarantee.
 *   40% plan progress · 35% last two mock exams · 15% volume · 10% consistency.
 * A serious mistake in either of the last two mock exams removes at least 30 points.
 */

export const READINESS_WEIGHTS = { plan: 40, mock: 35, volume: 15, consistency: 10 } as const;

/** Volume reaches ~95% of its weight at 300 km and 25 h (diminishing returns). */
const KM_SCALE = 100;
const HOURS_SCALE = 25 / 3;

const CONSISTENCY_WINDOW_DAYS = 21;
/** Two sessions a week over three weeks. */
const CONSISTENCY_TARGET = 6;

const SERIOUS_PENALTY = 30;
const EXTRA_SERIOUS_PENALTY = 5;

/** Each minor mistake takes this share off a mock exam's quality. */
const MINOR_WEIGHT = 0.1;

export interface ReadinessInput {
  stagesCompleted: number;
  /** Newest first; only the first two count. */
  mockExams: readonly MockExamTally[];
  totalKm: number;
  totalHours: number;
  /** ISO timestamps of session starts. */
  sessionDates: readonly string[];
  now?: Date;
}

export interface ReadinessBreakdown {
  plan: number;
  mock: number;
  volume: number;
  consistency: number;
  seriousPenalty: number;
}

export type ReadinessBand = 'not_yet' | 'almost' | 'ready';

export interface Readiness {
  score: number;
  band: ReadinessBand;
  breakdown: ReadinessBreakdown;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const saturate = (value: number, scale: number) => 1 - Math.exp(-Math.max(0, value) / scale);

const examQuality = ({ minor, serious }: MockExamTally) =>
  serious > 0 ? 0 : clamp01(1 - minor * MINOR_WEIGHT);

export const readinessBand = (score: number): ReadinessBand => {
  if (score >= 80) return 'ready';
  if (score >= 50) return 'almost';
  return 'not_yet';
};

export function computeReadiness(input: ReadinessInput): Readiness {
  const now = input.now ?? new Date();
  const lastTwo = input.mockExams.slice(0, 2);

  const plan = READINESS_WEIGHTS.plan * clamp01(input.stagesCompleted / STAGE_COUNT);

  // Missing exams count as zero: two clean mock exams are what earns the full weight.
  const mock = (READINESS_WEIGHTS.mock * lastTwo.reduce((sum, exam) => sum + examQuality(exam), 0)) / 2;

  const volume =
    READINESS_WEIGHTS.volume * (0.5 * saturate(input.totalKm, KM_SCALE) + 0.5 * saturate(input.totalHours, HOURS_SCALE));

  const windowStart = now.getTime() - CONSISTENCY_WINDOW_DAYS * 86_400_000;
  const recentSessions = input.sessionDates.filter((iso) => {
    const time = new Date(iso).getTime();
    return time >= windowStart && time <= now.getTime();
  }).length;
  const consistency = READINESS_WEIGHTS.consistency * clamp01(recentSessions / CONSISTENCY_TARGET);

  const seriousCount = lastTwo.reduce((sum, exam) => sum + exam.serious, 0);
  const seriousPenalty = seriousCount > 0 ? SERIOUS_PENALTY + (seriousCount - 1) * EXTRA_SERIOUS_PENALTY : 0;

  const raw = plan + mock + volume + consistency - seriousPenalty;
  const score = Math.round(Math.min(100, Math.max(0, raw)));

  return {
    score,
    band: readinessBand(score),
    breakdown: { plan, mock, volume, consistency, seriousPenalty },
  };
}

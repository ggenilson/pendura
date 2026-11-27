/**
 * Domain vocabulary shared by the mobile app, the edge functions and (later) the school dashboard.
 * Values match the Postgres check constraints in supabase/migrations.
 */

export const STAGE_COUNT = 8;

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type Gearbox = 'manual' | 'automatic';

export type Confidence = 'never' | 'little' | 'confident';

export type Severity = 'minor' | 'serious';

/** Mock exam / mistake categories. Draft list — TODO(instructor): validate against the official criteria. */
export const ERROR_CATEGORIES = [
  'mirrors',
  'signalling',
  'priority',
  'speed',
  'lanePosition',
  'manoeuvres',
  'signsLights',
  'pedestrians',
] as const;

export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export const CRITICAL_POINT_TYPES = [
  'multi_lane_roundabout',
  'mini_roundabout',
  'uncontrolled_junction',
  'uphill_stop',
  'dangerous_crossing',
  'hidden_sign',
  'road_narrowing',
  'school_zone',
] as const;

export type CriticalPointType = (typeof CRITICAL_POINT_TYPES)[number];

export type MockOutcome = 'likely_pass' | 'at_risk' | 'likely_fail';

export interface MockExamTally {
  minor: number;
  serious: number;
}

/** Where the learner starts, from the onboarding confidence question. */
export const startingStageFor = (confidence: Confidence, gearbox: Gearbox): StageNumber => {
  if (confidence === 'never') return 1;
  if (confidence === 'little') return gearbox === 'manual' ? 2 : 3;
  return 3;
};

export const isStageNumber = (value: number): value is StageNumber =>
  Number.isInteger(value) && value >= 1 && value <= STAGE_COUNT;

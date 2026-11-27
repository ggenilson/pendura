import type { MockExamTally, MockOutcome } from './domain';

/**
 * Minor mistakes from which a mock exam counts as "at risk".
 * TODO(instructor): replace with the official practical-exam rule once confirmed.
 */
export const MINOR_AT_RISK_THRESHOLD = 5;

/** Estimated outcome of one mock exam. An estimate, never a promise. */
export const mockOutcome = ({ minor, serious }: MockExamTally): MockOutcome => {
  if (serious > 0) return 'likely_fail';
  if (minor >= MINOR_AT_RISK_THRESHOLD) return 'at_risk';
  return 'likely_pass';
};

/** 0–100 for one mock exam, for the history chart. Any serious mistake caps it at 40. */
export const mockScore = ({ minor, serious }: MockExamTally): number => {
  const base = Math.max(0, 100 - minor * 8);
  if (serious === 0) return base;
  return Math.max(0, Math.min(40, base) - (serious - 1) * 15);
};

/**
 * Spec 4.6: at least one serious mistake in the last two mock exams → recommend the school's
 * assessment test before the exam (a fail without it means a 4-month wait).
 * `recent` is newest first.
 */
export const shouldRecommendAssessment = (recent: readonly MockExamTally[]): boolean =>
  recent.slice(0, 2).some((exam) => exam.serious > 0);

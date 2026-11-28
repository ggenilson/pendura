import { THEORY_EXAM } from '@pendura/shared';

import { THEORY_IMAGES } from './images';
import pack from './pack.json';

/**
 * The bundled theory question bank (category B), built by scripts/theory/build-pack.mjs from the
 * IMT's public question bank. Questions are official pt-PT text ("Fonte: IMT"); answers are ours
 * and only ship once verified (dev builds may include unverified ones, flagged in the UI).
 */
export type AnswerStatus = 'verified' | 'ai_suggested';

export interface TheoryQuestion {
  id: string;
  text: string;
  options: { key: string; text: string }[];
  answer: string;
  status: AnswerStatus;
  explanation: string | null;
  legalReference: string | null;
  /** AI confidence 0–1 for unverified answers; the instructor reviews low ones first. */
  confidence?: number | null;
  topics: string[];
  image: string | null;
  source: { group: number; page: number } | null;
}

export const THEORY_QUESTIONS: readonly TheoryQuestion[] = pack.questions as TheoryQuestion[];

const byId = new Map(THEORY_QUESTIONS.map((q) => [q.id, q]));

export const theoryQuestion = (id: string) => byId.get(id);

export const theoryImage = (file: string | null) => (file ? THEORY_IMAGES[file] : undefined);

/** Topics in display order, with a Lucide icon each. Names live in the locale files. */
export const THEORY_TOPICS = [
  'signs',
  'priority',
  'roundabouts_junctions',
  'speed',
  'overtaking',
  'parking_stopping',
  'lights',
  'vulnerable_users',
  'defensive_driving',
  'motorway',
  'alcohol_drugs',
  'vision_perception',
  'vehicle_mechanics',
  'safety_equipment',
  'accidents_first_aid',
  'law_fines',
  'eco_driving',
  'general',
] as const;

export type TheoryTopic = (typeof THEORY_TOPICS)[number];

export const questionsInTopic = (topic: string) => THEORY_QUESTIONS.filter((q) => q.topics.includes(topic));

/**
 * Fixed tests ("Testes fixos"): the bank cut into stable sets of 30, so a learner can retake
 * test 3. Every test has exactly 30 questions: the last one is completed from the start of the
 * bank (always the same questions, so retakes stay comparable).
 */
export const FIXED_TEST_SIZE = THEORY_EXAM.questions;

export const fixedTests = (): string[][] => {
  const ids = THEORY_QUESTIONS.map((q) => q.id);
  const tests: string[][] = [];
  for (let i = 0; i < ids.length; i += FIXED_TEST_SIZE) {
    const test = ids.slice(i, i + FIXED_TEST_SIZE);
    if (test.length < FIXED_TEST_SIZE && ids.length >= FIXED_TEST_SIZE) test.push(...ids.slice(0, FIXED_TEST_SIZE - test.length));
    tests.push(test);
  }
  return tests;
};

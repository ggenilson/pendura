import { THEORY_QUESTIONS, type TheoryQuestion } from '@/content/theory';
import { db } from '@/lib/db';

/**
 * Tutor review of the AI-suggested answers. Verdicts live on the device and are exported as JSON;
 * `scripts/theory/build-pack.mjs --reviews` turns them into verified answers. Nothing here
 * reaches learners until the pack is rebuilt.
 */
export type ReviewVerdict = 'confirmed' | 'corrected' | 'rejected';

export interface Review {
  questionId: string;
  verdict: ReviewVerdict;
  answer: string | null;
  note: string | null;
  reviewedAt: string;
}

interface ReviewRow {
  question_id: string;
  verdict: ReviewVerdict;
  answer: string | null;
  note: string | null;
  reviewed_at: string;
}

const toReview = (row: ReviewRow): Review => ({
  questionId: row.question_id,
  verdict: row.verdict,
  answer: row.answer,
  note: row.note,
  reviewedAt: row.reviewed_at,
});

/** Least certain first: marked "[verificar]", then by AI confidence, then by id for a stable order. */
export const reviewOrder = (a: TheoryQuestion, b: TheoryQuestion) => {
  const flag = (q: TheoryQuestion) => (q.explanation?.includes('[verificar]') ? 0 : 1);
  return flag(a) - flag(b) || (a.confidence ?? 1) - (b.confidence ?? 1) || a.id.localeCompare(b.id);
};

export const REVIEW_QUEUE: readonly TheoryQuestion[] = THEORY_QUESTIONS.filter((q) => q.status !== 'verified')
  .slice()
  .sort(reviewOrder);

export const theoryReviewRepository = {
  all: async (): Promise<Map<string, Review>> => {
    const rows = await db().getAllAsync<ReviewRow>('SELECT * FROM theory_reviews');
    return new Map(rows.map((row) => [row.question_id, toReview(row)]));
  },

  save: async (review: { questionId: string; verdict: ReviewVerdict; answer?: string | null; note?: string | null }) => {
    await db().runAsync(
      `INSERT INTO theory_reviews (question_id, verdict, answer, note, reviewed_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(question_id) DO UPDATE SET verdict = excluded.verdict, answer = excluded.answer, note = excluded.note, reviewed_at = excluded.reviewed_at`,
      review.questionId,
      review.verdict,
      review.answer ?? null,
      review.note ?? null,
      new Date().toISOString(),
    );
  },

  /** JSON for data/theory/reviews.json. */
  exportJson: async (): Promise<string> => {
    const reviews = [...(await theoryReviewRepository.all()).values()];
    return JSON.stringify({ exportedAt: new Date().toISOString(), reviews }, null, 2);
  },
};

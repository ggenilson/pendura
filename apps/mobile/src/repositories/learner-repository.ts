import { isStageNumber, startingStageFor, type Confidence, type Gearbox, type StageNumber } from '@pendura/shared';

import { db, transaction } from '@/lib/db';
import { inviteCode, newId } from '@/lib/ids';
import type { Learner, OnboardingAnswers, Plan } from '@/models/learner';

interface LearnerRow {
  id: string;
  name: string;
  birth_year: number | null;
  has_tutor: number;
  tutor_name: string | null;
  imt_notified_at: string | null;
  school_name: string | null;
  exam_center_id: string | null;
  gearbox: Gearbox;
  confidence: Confidence;
  current_stage: number;
  plan: Plan;
  safety_accepted_at: string | null;
  invite_code: string | null;
  created_at: string;
}

const toLearner = (row: LearnerRow): Learner => ({
  id: row.id,
  name: row.name,
  birthYear: row.birth_year,
  hasTutor: Boolean(row.has_tutor),
  tutorName: row.tutor_name,
  imtNotifiedAt: row.imt_notified_at,
  schoolName: row.school_name,
  examCenterId: row.exam_center_id,
  gearbox: row.gearbox,
  confidence: row.confidence,
  currentStage: isStageNumber(row.current_stage) ? row.current_stage : 1,
  plan: row.plan === 'complete' ? 'complete' : 'free',
  safetyAcceptedAt: row.safety_accepted_at,
  inviteCode: row.invite_code,
  createdAt: row.created_at,
});

export type LearnerPatch = Partial<
  Pick<Learner, 'name' | 'tutorName' | 'hasTutor' | 'imtNotifiedAt' | 'schoolName' | 'examCenterId' | 'gearbox' | 'currentStage'>
>;

const COLUMN: Record<keyof LearnerPatch, string> = {
  name: 'name',
  tutorName: 'tutor_name',
  hasTutor: 'has_tutor',
  imtNotifiedAt: 'imt_notified_at',
  schoolName: 'school_name',
  examCenterId: 'exam_center_id',
  gearbox: 'gearbox',
  currentStage: 'current_stage',
};

export const learnerRepository = {
  get: async (): Promise<Learner | null> => {
    const row = await db().getFirstAsync<LearnerRow>('SELECT * FROM learner LIMIT 1');
    return row ? toLearner(row) : null;
  },

  /** Finishes onboarding: creates the learner and unlocks stages up to the starting one. */
  create: async (answers: OnboardingAnswers): Promise<Learner> => {
    const now = new Date().toISOString();
    const id = newId();
    const stage: StageNumber = startingStageFor(answers.confidence, answers.gearbox);
    await transaction(async (tx) => {
      await tx.runAsync('DELETE FROM learner');
      await tx.runAsync(
        `INSERT INTO learner (id, name, birth_year, has_tutor, tutor_name, imt_notified_at, school_name, exam_center_id,
          gearbox, confidence, current_stage, invite_code, safety_accepted_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        answers.name.trim(),
        answers.birthYear,
        answers.hasTutor ? 1 : 0,
        answers.tutorName?.trim() || null,
        answers.imtNotifiedAt,
        answers.schoolName?.trim() || null,
        answers.examCenterId,
        answers.gearbox,
        answers.confidence,
        stage,
        inviteCode(),
        now,
        now,
        now,
      );
      for (let s = 1; s <= stage; s += 1) {
        await tx.runAsync(
          `INSERT OR REPLACE INTO stage_progress (stage, sessions_done, completed_at, unlocked_at) VALUES (?, 0, ?, ?)`,
          s,
          s < stage ? now : null,
          now,
        );
      }
    });
    const learner = await learnerRepository.get();
    if (!learner) throw new Error('Learner not saved');
    return learner;
  },

  update: async (patch: LearnerPatch): Promise<void> => {
    const entries = Object.entries(patch) as [keyof LearnerPatch, unknown][];
    if (!entries.length) return;
    const sets = entries.map(([key]) => `${COLUMN[key]} = ?`).join(', ');
    const values = entries.map(([, value]) => (typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number | null)));
    await db().runAsync(`UPDATE learner SET ${sets}, updated_at = ?, synced_at = NULL`, ...values, new Date().toISOString());
  },
};

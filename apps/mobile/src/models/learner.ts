import type { Confidence, Gearbox, StageNumber } from '@pendura/shared';

export type Plan = 'free' | 'complete';

/** The learner who owns the account (§2), as stored on the device. */
export interface Learner {
  id: string;
  name: string;
  birthYear: number | null;
  hasTutor: boolean;
  tutorName: string | null;
  /** "YYYY-MM-DD" — when the school notified the tutor to the IMT. */
  imtNotifiedAt: string | null;
  schoolName: string | null;
  examCenterId: string | null;
  gearbox: Gearbox;
  confidence: Confidence;
  currentStage: StageNumber;
  plan: Plan;
  safetyAcceptedAt: string | null;
  inviteCode: string | null;
  createdAt: string;
}

/** What onboarding collects. */
export interface OnboardingAnswers {
  name: string;
  birthYear: number | null;
  hasTutor: boolean;
  tutorName: string | null;
  imtNotifiedAt: string | null;
  schoolName: string | null;
  examCenterId: string | null;
  gearbox: Gearbox;
  confidence: Confidence;
}

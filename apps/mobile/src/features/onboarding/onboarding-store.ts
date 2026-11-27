import type { Confidence, Gearbox } from '@pendura/shared';
import { create } from 'zustand';

import type { OnboardingAnswers } from '@/models/learner';

/** Answers collected one screen at a time, saved only when the safety notice is accepted. */
interface OnboardingState {
  name: string;
  adult: boolean;
  hasTutor: boolean | null;
  tutorName: string;
  imtNotifiedAt: string | null;
  imtUnknown: boolean;
  schoolName: string;
  examCenterId: string | null;
  gearbox: Gearbox | null;
  confidence: Confidence | null;
  set: (patch: Partial<Omit<OnboardingState, 'set' | 'answers' | 'reset'>>) => void;
  answers: () => OnboardingAnswers | null;
  reset: () => void;
}

const initial = {
  name: '',
  adult: false,
  hasTutor: null,
  tutorName: '',
  imtNotifiedAt: null,
  imtUnknown: false,
  schoolName: '',
  examCenterId: null,
  gearbox: null,
  confidence: null,
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  ...initial,
  set: (patch) => set(patch),
  answers: () => {
    const s = get();
    if (!s.name.trim() || !s.adult || s.hasTutor === null || !s.gearbox || !s.confidence) return null;
    return {
      name: s.name.trim(),
      birthYear: null,
      hasTutor: s.hasTutor,
      tutorName: s.hasTutor ? s.tutorName.trim() || null : null,
      imtNotifiedAt: s.imtUnknown ? null : s.imtNotifiedAt,
      schoolName: s.schoolName.trim() || null,
      examCenterId: s.examCenterId,
      gearbox: s.gearbox,
      confidence: s.confidence,
    };
  },
  reset: () => set(initial),
}));

import type { ErrorCategory, LatLng, MockOutcome, Severity, StageNumber } from '@pendura/shared';

export type SessionKind = 'practice' | 'mock';

export interface TutorRating {
  calm: number;
  control: number;
  attention: number;
}

export interface Session {
  id: string;
  kind: SessionKind;
  stage: StageNumber;
  routeId: string | null;
  startedAt: string;
  endedAt: string | null;
  distanceM: number;
  durationS: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  rating: TutorRating | null;
  notes: string | null;
}

export interface SessionError {
  id: string;
  sessionId: string;
  category: ErrorCategory;
  severity: Severity;
  location: LatLng | null;
  createdAt: string;
}

export interface TrackPoint extends LatLng {
  recordedAt: number;
  speedKmh: number | null;
}

export interface SessionDetail extends Session {
  path: TrackPoint[];
  errors: SessionError[];
}

export interface MockExam {
  id: string;
  sessionId: string;
  minor: number;
  serious: number;
  result: MockOutcome;
  createdAt: string;
}

export interface MockExamDetail extends MockExam {
  session: SessionDetail;
}

export interface StageProgress {
  stage: StageNumber;
  sessionsDone: number;
  completedAt: string | null;
  unlockedAt: string | null;
}

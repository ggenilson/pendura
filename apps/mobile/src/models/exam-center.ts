import type { CriticalPointType, LatLng, StageNumber } from '@pendura/shared';

export interface CriticalPoint extends LatLng {
  id: string;
  type: CriticalPointType;
  name: string;
  description: string;
  tip: string;
  stage: StageNumber;
}

export interface TrainingRoute {
  id: string;
  name: string;
  distanceM: number;
  durationS: number;
  pointIds: string[];
  path: LatLng[];
}

export interface ExamCenter extends LatLng {
  id: string;
  name: string;
  district: string;
  /** The data is a placeholder until local instructors validate it. */
  placeholder: boolean;
  /** IMT-run, private (ACP, ANIECA…), or the development demo. */
  type: 'imt' | 'private' | 'demo';
  address: string | null;
  /** Coordinates geocoded from the address rather than published by IMT. */
  approximate: boolean;
  points: CriticalPoint[];
  routes: TrainingRoute[];
}

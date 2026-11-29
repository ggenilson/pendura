import { isMoving, type ErrorCategory, type LatLng, type Severity, type StageNumber } from '@pendura/shared';
import { create } from 'zustand';

import { StorageKey } from '@/constants/storage-keys';
import { deviceStorage } from '@/lib/device-storage';
import type { ActiveSessionRef, TrackingMode } from '@/lib/location';
import type { SessionKind } from '@/models/session';

export interface LoggedError {
  id: string;
  category: ErrorCategory;
  severity: Severity;
}

/**
 * The session being driven right now. Lives in memory for the UI; its id is also written to
 * device storage so the background location task (and a restarted app) know where to write.
 */
interface DriveState {
  sessionId: string | null;
  kind: SessionKind;
  stage: StageNumber;
  startedAt: string | null;
  /** The practice route being driven, if one was picked on the map. */
  routeId: string | null;
  /** Speak the route's critical points as the car approaches them. */
  voice: boolean;
  tracking: TrackingMode | null;
  speedKmh: number | null;
  position: LatLng | null;
  distanceM: number;
  errors: LoggedError[];
  /** The tutor confirmed they are the passenger, so mistakes can be logged while moving. */
  passengerConfirmed: boolean;
  begin: (ref: ActiveSessionRef & { stage: StageNumber; tracking: TrackingMode; routeId?: string | null; voice?: boolean }) => void;
  setLive: (live: { speedKmh?: number | null; position?: LatLng; distanceM?: number }) => void;
  addError: (error: LoggedError) => void;
  removeError: (id: string) => void;
  confirmPassenger: () => void;
  end: () => void;
}

export const useDriveStore = create<DriveState>((set) => ({
  sessionId: null,
  kind: 'practice',
  stage: 1,
  startedAt: null,
  routeId: null,
  voice: false,
  tracking: null,
  speedKmh: null,
  position: null,
  distanceM: 0,
  errors: [],
  passengerConfirmed: false,
  begin: ({ id, kind, startedAt, stage, tracking, routeId = null, voice = false }) => {
    deviceStorage.write(StorageKey.ACTIVE_SESSION, { id, kind, startedAt } satisfies ActiveSessionRef);
    set({
      sessionId: id,
      kind,
      stage,
      startedAt,
      routeId,
      voice,
      tracking,
      speedKmh: null,
      position: null,
      distanceM: 0,
      errors: [],
      passengerConfirmed: kind === 'mock',
    });
  },
  setLive: (live) => set((state) => ({ ...state, ...live })),
  addError: (error) => set((state) => ({ errors: [...state.errors, error] })),
  removeError: (id) => set((state) => ({ errors: state.errors.filter((e) => e.id !== id) })),
  confirmPassenger: () => set({ passengerConfirmed: true }),
  end: () => {
    deviceStorage.remove(StorageKey.ACTIVE_SESSION);
    set({ sessionId: null, startedAt: null, routeId: null, voice: false, tracking: null, errors: [], speedKmh: null, passengerConfirmed: false });
  },
}));

/** The safety lock (§4.5): above 5 km/h only "Log mistake" and "End" stay available. */
export const useIsMoving = () => useDriveStore((state) => isMoving(state.speedKmh));

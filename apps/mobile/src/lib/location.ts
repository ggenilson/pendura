import { haversineMeters, msToKmh, type LatLng } from '@pendura/shared';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { StorageKey } from '@/constants/storage-keys';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/api-error';
import { deviceStorage } from '@/lib/device-storage';
import { sessionRepository, type NewPoint } from '@/repositories/session-repository';

/**
 * Background GPS for practice sessions (§4.5): records the path with the screen locked.
 * Balanced accuracy and a 10 m distance filter to save battery. The task is defined at module
 * load, so this file must be imported once from the root layout.
 */
export const LOCATION_TASK = 'pendura.session-location';

export interface ActiveSessionRef {
  id: string;
  kind: 'practice' | 'mock';
  startedAt: string;
}

const toPoint = (location: Location.LocationObject): NewPoint => ({
  recordedAt: location.timestamp,
  latitude: location.coords.latitude,
  longitude: location.coords.longitude,
  speedKmh: location.coords.speed !== null && location.coords.speed >= 0 ? msToKmh(location.coords.speed) : null,
  accuracy: location.coords.accuracy,
});

if (!TaskManager.isTaskDefined(LOCATION_TASK)) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    const active = deviceStorage.read<ActiveSessionRef>(StorageKey.ACTIVE_SESSION);
    if (!active) return;
    await sessionRepository.addPoints(active.id, data.locations.map(toPoint));
  });
}

export type TrackingMode = 'background' | 'foreground';

/** Asks for location. Throws LOCATION_DENIED without foreground access. */
export async function requestLocation(): Promise<{ background: boolean }> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') throw new ApiError('LOCATION_DENIED');
  const background = await Location.requestBackgroundPermissionsAsync().catch(() => null);
  return { background: background?.status === 'granted' };
}

/** Starts recording the active session. Falls back to foreground-only without "Always". */
export async function startTracking(): Promise<TrackingMode> {
  const { background } = await requestLocation();
  if (!background) return 'foreground';
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return 'background';
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced,
    distanceInterval: 10,
    activityType: Location.ActivityType.AutomotiveNavigation,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: i18n.t('location.notificationTitle'),
      notificationBody: i18n.t('location.notificationBody'),
      notificationColor: '#F5B93D',
    },
  });
  return 'background';
}

export async function stopTracking() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

/**
 * Live position for the UI (speed lock, mistake positions). In foreground-only mode it also
 * stores the points, since the background task is not running.
 */
export async function watchLive(
  onUpdate: (update: { speedKmh: number | null; position: LatLng }) => void,
  persistTo: string | null,
) {
  let previous: NewPoint | null = null;
  return Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, distanceInterval: 5, timeInterval: 1000 },
    (location) => {
      const point = toPoint(location);
      // Some receivers (and simulated routes) report no speed: derive it from the last fix.
      let speedKmh = point.speedKmh;
      if (speedKmh === null && previous) {
        const seconds = (point.recordedAt - previous.recordedAt) / 1000;
        if (seconds >= 0.5 && seconds <= 30) speedKmh = msToKmh(haversineMeters(previous, point) / seconds);
      }
      previous = point;
      onUpdate({ speedKmh, position: { latitude: point.latitude, longitude: point.longitude } });
      if (persistTo) void sessionRepository.addPoints(persistTo, [point]);
    },
  );
}

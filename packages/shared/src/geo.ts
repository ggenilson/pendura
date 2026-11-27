export interface LatLng {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_M = 6_371_000;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres. */
export const haversineMeters = (a: LatLng, b: LatLng): number => {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
};

/** Total length of a path in metres. */
export const pathLengthMeters = (path: readonly LatLng[]): number => {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += haversineMeters(path[i - 1]!, path[i]!);
  return total;
};

/** Speed above which the car counts as moving and the UI locks (spec 4.5). */
export const MOVING_SPEED_KMH = 5;

export const msToKmh = (metresPerSecond: number) => metresPerSecond * 3.6;

export const isMoving = (speedKmh: number | null | undefined) => (speedKmh ?? 0) > MOVING_SPEED_KMH;

/** Spec 4.4: peak hours to warn about (07:30–09:30, 17:30–19:30), local time. */
export const isPeakHour = (date: Date = new Date()): boolean => {
  const minutes = date.getHours() * 60 + date.getMinutes();
  return (minutes >= 450 && minutes < 570) || (minutes >= 1050 && minutes < 1170);
};

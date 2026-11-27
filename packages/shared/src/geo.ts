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

/**
 * Douglas–Peucker simplification in metres (local equirectangular projection, fine at city
 * scale). Keeps the shape of a drive with a fraction of the points, so only a light trail is
 * uploaded (PENDURA.md §8: the raw GPS log never leaves the phone). Endpoints are always kept;
 * if the result still exceeds `maxPoints`, the tolerance doubles until it fits.
 */
export function simplifyPath<T extends LatLng>(points: readonly T[], toleranceMeters = 10, maxPoints = 500): T[] {
  if (points.length <= 2) return [...points];
  const lat0 = (points[0]!.latitude * Math.PI) / 180;
  const xy = points.map((p) => [((p.longitude * Math.PI) / 180) * Math.cos(lat0) * 6_371_000, ((p.latitude * Math.PI) / 180) * 6_371_000] as const);

  const distanceToSegment = (i: number, a: number, b: number) => {
    const [px, py] = xy[i]!;
    const [ax, ay] = xy[a]!;
    const [bx, by] = xy[b]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };

  const run = (tolerance: number) => {
    const keep = new Uint8Array(points.length);
    keep[0] = 1;
    keep[points.length - 1] = 1;
    const stack: [number, number][] = [[0, points.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop()!;
      let worst = -1;
      let worstDistance = 0;
      for (let i = a + 1; i < b; i += 1) {
        const d = distanceToSegment(i, a, b);
        if (d > worstDistance) {
          worstDistance = d;
          worst = i;
        }
      }
      if (worst !== -1 && worstDistance > tolerance) {
        keep[worst] = 1;
        stack.push([a, worst], [worst, b]);
      }
    }
    return points.filter((_, i) => keep[i] === 1);
  };

  let tolerance = toleranceMeters;
  let result = run(tolerance);
  while (result.length > maxPoints) {
    tolerance *= 2;
    result = run(tolerance);
  }
  return result;
}

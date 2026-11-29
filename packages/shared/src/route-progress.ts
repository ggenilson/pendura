import { haversineMeters, type LatLng } from './geo';

export interface RoutePoint extends LatLng {
  id: string;
}

/** Passing within this distance of a critical point counts as having driven through it. */
export const POINT_REACHED_M = 40;
/** Mistakes logged this close to a critical point are shown against that point. */
export const POINT_ERROR_RADIUS_M = 60;
/** Drive Mode announces a critical point once the car is this close. */
export const POINT_ANNOUNCE_M = 250;

/** Ids of the points the path came within `radius` metres of. */
export function reachedPoints(path: readonly LatLng[], points: readonly RoutePoint[], radius = POINT_REACHED_M): Set<string> {
  const reached = new Set<string>();
  for (const point of points) {
    if (path.some((p) => haversineMeters(p, point) <= radius)) reached.add(point.id);
  }
  return reached;
}

/** How many of `located` (mistakes with a position) happened near each point. */
export function errorsNearPoints(
  located: readonly LatLng[],
  points: readonly RoutePoint[],
  radius = POINT_ERROR_RADIUS_M,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const point of points) {
    const n = located.filter((e) => haversineMeters(e, point) <= radius).length;
    if (n) counts.set(point.id, n);
  }
  return counts;
}

/**
 * The next point to drive to, with its distance from `position`: the first unreached point
 * after the last one reached (a point skipped earlier stays behind), or else the first
 * unreached one. Null when every point is done (or there are none).
 */
export function nextPoint<T extends RoutePoint>(
  position: LatLng | null,
  ordered: readonly T[],
  reached: ReadonlySet<string>,
): { point: T; distanceM: number | null } | null {
  let last = -1;
  ordered.forEach((p, i) => {
    if (reached.has(p.id)) last = i;
  });
  const point = ordered.slice(last + 1).find((p) => !reached.has(p.id)) ?? ordered.find((p) => !reached.has(p.id));
  if (!point) return null;
  return { point, distanceM: position ? haversineMeters(position, point) : null };
}

/** Points to announce now: not reached, not announced before, and within `radius` metres. */
export function pointsToAnnounce<T extends RoutePoint>(
  position: LatLng,
  points: readonly T[],
  done: ReadonlySet<string>,
  radius = POINT_ANNOUNCE_M,
): T[] {
  return points
    .filter((p) => !done.has(p.id))
    .map((p) => ({ p, d: haversineMeters(position, p) }))
    .filter(({ d }) => d <= radius)
    .sort((a, b) => a.d - b.d)
    .map(({ p }) => p);
}

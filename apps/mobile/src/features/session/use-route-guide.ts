import { haversineMeters, nextPoint, pointsToAnnounce, POINT_REACHED_M, type LatLng } from '@pendura/shared';
import * as Speech from 'expo-speech';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useDriveStore } from '@/features/session/drive-store';
import { useExamCenter, useLearner } from '@/hooks/use-data';
import { currentLanguage } from '@/i18n';
import type { CriticalPoint, TrainingRoute } from '@/models/exam-center';

/** Distances are spoken rounded to 50 m: "in 200 metres", never "in 187 metres". */
const roundTo50 = (m: number) => Math.max(50, Math.round(m / 50) * 50);

export interface RouteGuide {
  route: TrainingRoute;
  next: { point: CriticalPoint; distanceM: number | null } | null;
  reached: number;
  total: number;
}

/**
 * Drive Mode with a practice route (§4.5): tracks which critical points the car has passed and,
 * when voice cues are on, speaks each one once as the car gets close. Hands-free by design:
 * nothing here needs a tap.
 */
export function useRouteGuide(): RouteGuide | null {
  const { t } = useTranslation();
  const routeId = useDriveStore((s) => s.routeId);
  const voice = useDriveStore((s) => s.voice);
  const position = useDriveStore((s) => s.position);
  const { data: learner } = useLearner();
  const center = useExamCenter(learner?.examCenterId);
  const route = routeId ? (center?.routes.find((r) => r.id === routeId) ?? null) : null;

  const points = useMemo(() => {
    if (!route || !center) return [];
    const byId = new Map(center.points.map((p) => [p.id, p]));
    return route.pointIds.map((id) => byId.get(id)).filter((p): p is CriticalPoint => Boolean(p));
  }, [route, center]);

  const [reached, setReached] = useState<ReadonlySet<string>>(new Set());
  const announced = useRef(new Set<string>());
  // Survives a refetch of the centre (new `points` array) so passed points stay passed.
  const passed = useRef(new Set<string>());

  // Follows the GPS position from the store (not render), so passing a point is recorded once.
  useEffect(() => {
    if (!points.length) return;
    const done = passed.current;
    const visit = (here: LatLng | null) => {
      if (!here) return;
      const newlyReached = points.filter((p) => !done.has(p.id) && haversineMeters(here, p) <= POINT_REACHED_M);
      if (newlyReached.length) {
        newlyReached.forEach((p) => done.add(p.id));
        setReached(new Set(done));
      }

      if (!voice) return;
      const due = pointsToAnnounce(here, points, new Set([...announced.current, ...done]));
      const first = due[0];
      if (!first) return;
      // Announce the nearest one; mark the others too so two close points do not talk over each other.
      due.forEach((p) => announced.current.add(p.id));
      Speech.speak(
        t('session.voiceAhead', {
          distance: roundTo50(haversineMeters(here, first)),
          type: t(`map.types.${first.type}`),
          tip: first.tip,
        }),
        { language: currentLanguage() === 'en' ? 'en-GB' : 'pt-PT' },
      );
    };
    // The first fix can arrive before this runs (the car is parked on the first point).
    visit(useDriveStore.getState().position);
    return useDriveStore.subscribe((state, prev) => {
      if (state.position !== prev.position) visit(state.position);
    });
  }, [points, voice, t]);

  useEffect(() => () => void Speech.stop(), []);

  if (!route) return null;
  return { route, next: nextPoint(position, points, reached), reached: reached.size, total: points.length };
}

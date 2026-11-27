import { useMutation } from '@tanstack/react-query';
import { deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { useDriveStore } from '@/features/session/drive-store';
import { useRefreshAll } from '@/hooks/use-data';
import { haptics } from '@/hooks/use-haptics';
import { stopTracking, watchLive } from '@/lib/location';
import { sessionRepository } from '@/repositories/session-repository';
import { syncAll } from '@/repositories/sync-repository';

/**
 * While a session is open: live speed and position (for the safety lock and mistake positions)
 * and the distance recorded so far. Without background permission, this also stores the path.
 */
export function useLiveSession() {
  const sessionId = useDriveStore((s) => s.sessionId);
  const tracking = useDriveStore((s) => s.tracking);
  const setLive = useDriveStore((s) => s.setLive);

  useEffect(() => {
    if (!sessionId) return;
    let alive = true;
    let subscription: { remove: () => void } | null = null;
    void watchLive(
      ({ speedKmh, position }) => {
        if (alive) setLive({ speedKmh, position });
      },
      tracking === 'foreground' ? sessionId : null,
    )
      .then((sub) => {
        if (alive) subscription = sub;
        else sub.remove();
      })
      .catch(() => undefined);

    const poll = setInterval(() => {
      void sessionRepository.liveStats(sessionId).then((stats) => {
        if (alive) setLive({ distanceM: stats.distanceM });
      });
    }, 2000);

    return () => {
      alive = false;
      subscription?.remove();
      clearInterval(poll);
    };
  }, [sessionId, tracking, setLive]);
}

/** Seconds since the session started, ticking once a second. */
export function useElapsed(startedAt: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return startedAt ? Math.max(0, (now - new Date(startedAt).getTime()) / 1000) : 0;
}

/** Stops GPS, saves totals, and opens the summary (or the mock exam result). */
export function useEndSession() {
  const end = useDriveStore((s) => s.end);
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: async ({ sessionId, discard }: { sessionId: string; discard?: boolean }) => {
      await stopTracking().catch(() => undefined);
      deactivateKeepAwake('drive');
      if (discard) {
        await sessionRepository.discard(sessionId);
        return { sessionId, mockExamId: null, discarded: true };
      }
      const { mockExamId } = await sessionRepository.finish(sessionId);
      return { sessionId, mockExamId, discarded: false };
    },
    onSuccess: async ({ sessionId, mockExamId, discarded }) => {
      end();
      void syncAll().catch(() => undefined);
      await refreshAll();
      if (discarded) {
        router.dismissAll();
        return;
      }
      haptics.success();
      if (mockExamId) router.replace({ pathname: '/exam/result/[id]', params: { id: mockExamId, fresh: '1' } });
      else router.replace({ pathname: '/session/summary/[id]', params: { id: sessionId } });
    },
  });
}

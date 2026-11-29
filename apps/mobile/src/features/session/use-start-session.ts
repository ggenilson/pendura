import type { StageNumber } from '@pendura/shared';
import { useMutation } from '@tanstack/react-query';
import { activateKeepAwakeAsync } from 'expo-keep-awake';

import { useDriveStore } from '@/features/session/drive-store';
import { haptics } from '@/hooks/use-haptics';
import { startTracking } from '@/lib/location';
import type { SessionKind } from '@/models/session';
import { sessionRepository } from '@/repositories/session-repository';

/** Asks for location, creates the session row, starts GPS and opens Drive Mode state. */
export function useStartSession() {
  const begin = useDriveStore((s) => s.begin);
  return useMutation({
    mutationFn: async ({
      kind,
      stage,
      routeId = null,
      voice = false,
    }: {
      kind: SessionKind;
      stage: StageNumber;
      routeId?: string | null;
      voice?: boolean;
    }) => {
      const tracking = await startTracking();
      const id = await sessionRepository.start(kind, stage, routeId);
      const startedAt = new Date().toISOString();
      begin({ id, kind, startedAt, stage, tracking, routeId, voice });
      await activateKeepAwakeAsync('drive').catch(() => undefined);
      haptics.thump();
      return id;
    },
  });
}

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
    mutationFn: async ({ kind, stage }: { kind: SessionKind; stage: StageNumber }) => {
      const tracking = await startTracking();
      const id = await sessionRepository.start(kind, stage);
      const startedAt = new Date().toISOString();
      begin({ id, kind, startedAt, stage, tracking });
      await activateKeepAwakeAsync('drive').catch(() => undefined);
      haptics.thump();
      return id;
    },
  });
}

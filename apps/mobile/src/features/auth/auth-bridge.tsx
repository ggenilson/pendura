import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';
import { authRepository } from '@/repositories/auth-repository';
import { syncTheory } from '@/repositories/theory-sync-repository';
import { useRefreshAll } from '@/hooks/use-data';

/**
 * Keeps the app and Supabase in step: finishes magic-link sign-ins, and syncs theory progress when
 * the learner signs in and whenever the app comes back to the foreground. Renders nothing; does
 * nothing at all in local-only mode.
 */
export function AuthBridge() {
  const refreshAll = useRefreshAll();

  useEffect(() => {
    if (!supabase) return;
    const sync = () => void syncTheory().then((r) => (r === 'synced' ? refreshAll() : undefined)).catch(() => undefined);

    const handleUrl = (url: string | null) => {
      if (url) void authRepository.completeFromUrl(url).catch(() => undefined);
    };
    void Linking.getInitialURL().then(handleUrl);
    const link = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    const auth = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') sync();
    });
    const app = AppState.addEventListener('change', (state) => state === 'active' && sync());
    sync();
    return () => {
      link.remove();
      auth.data.subscription.unsubscribe();
      app.remove();
    };
  }, [refreshAll]);

  return null;
}

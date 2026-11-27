import { router } from 'expo-router';
import { useEffect } from 'react';

import { LoadingState } from '@/components/kit';
import { hasSession } from '@/repositories/sync-repository';

/**
 * The magic link opens pendura://auth/callback; AuthBridge completes the sign-in. Wait for the
 * session (up to ~5 s) before going back to the gate, which then restores the account's data.
 */
export default function AuthCallback() {
  useEffect(() => {
    let alive = true;
    void (async () => {
      for (let i = 0; i < 20 && alive && !(await hasSession()); i++) await new Promise((r) => setTimeout(r, 250));
      if (alive) router.replace('/');
    })();
    return () => {
      alive = false;
    };
  }, []);
  return <LoadingState />;
}

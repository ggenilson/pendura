import { router } from 'expo-router';
import { useEffect } from 'react';

import { LoadingState } from '@/components/kit';

/** The magic link opens pendura://auth/callback; AuthBridge completes the sign-in, we just move on. */
export default function AuthCallback() {
  useEffect(() => {
    const timer = setTimeout(() => router.replace('/'), 600);
    return () => clearTimeout(timer);
  }, []);
  return <LoadingState />;
}

import * as Linking from 'expo-linking';

import { ApiError } from '@/lib/api-error';
import { requireSupabase, supabase } from '@/lib/supabase';

export const authRepository = {
  sendMagicLink: async (email: string) => {
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new ApiError('INVALID_EMAIL');
    const { error } = await requireSupabase().auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: Linking.createURL('/auth/callback') },
    });
    if (error) {
      if (error.message.toLowerCase().includes('rate limit')) throw new ApiError('EMAIL_RATE_LIMIT');
      throw new ApiError('INTERNAL_ERROR', error.message);
    }
  },
  /** The signed-in user's email, or null (local-only mode or signed out). */
  currentEmail: async (): Promise<string | null> => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.user.email ?? null;
  },
  /** Finishes a magic-link sign-in from the deep link the email opened. Returns false when it is not one. */
  completeFromUrl: async (url: string): Promise<boolean> => {
    if (!supabase || !url.includes('auth/callback')) return false;
    const parsed = new URL(url);
    const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    const code = parsed.searchParams.get('code');
    const { error } =
      accessToken && refreshToken
        ? await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        : code
          ? await supabase.auth.exchangeCodeForSession(code)
          : { error: new Error('no credentials in link') };
    if (error) throw new ApiError('INTERNAL_ERROR', error.message);
    return true;
  },
  /** Erases the server account and all its data. Local data is wiped by the caller. */
  deleteAccount: async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw new ApiError('INTERNAL_ERROR', error.message);
    await supabase.auth.signOut();
  },
  signOut: async () => {
    await requireSupabase().auth.signOut();
  },
};

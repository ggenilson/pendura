import 'react-native-url-polyfill/auto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';
import { AppState, Platform } from 'react-native';

import { ApiError } from '@/lib/api-error';
import { BACKEND_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/config';

/**
 * The one Supabase client, or null in local-only mode. Only the public anon key ever reaches
 * the app; AI and other secrets stay in Edge Functions (§8).
 */
export const supabase: SupabaseClient | null = BACKEND_ENABLED
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storage: Storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new ApiError('BACKEND_DISABLED');
  return supabase;
}

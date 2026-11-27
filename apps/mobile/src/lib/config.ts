// Build-time configuration, read once. Everything else imports from here.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * A secret / service-role key bypasses Row Level Security, so it must never ship in the app.
 * Only publishable (`sb_publishable_…`) or legacy anon keys are accepted.
 */
const isSecretKey = (key: string) => {
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role';
  } catch {
    return false;
  }
};

if (supabaseAnonKey && isSecretKey(supabaseAnonKey)) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_ANON_KEY is a secret key. Use the publishable key (sb_publishable_…) — never the secret or service_role key.',
  );
}

/** Without Supabase config the app runs local-only: no account, everything stays on the device. */
export const BACKEND_ENABLED = Boolean(supabaseUrl && supabaseAnonKey);

export const SUPABASE_URL = supabaseUrl;
export const SUPABASE_ANON_KEY = supabaseAnonKey;

/** OpenStreetMap vector tiles (OpenMapTiles schema). OpenFreeMap needs no key; use your own account in production. */
export const MAP_TILES_URL = process.env.EXPO_PUBLIC_MAP_TILES_URL || 'https://tiles.openfreemap.org/planet';
export const MAP_GLYPHS_URL = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/**
 * Pre-launch: answers are AI suggestions until the tutor reviews them. The warning banner on the
 * Código screen only shows when this is "1", so testers can study without it.
 */
export const SHOW_REVIEW_BANNER = process.env.EXPO_PUBLIC_SHOW_REVIEW_BANNER === '1';

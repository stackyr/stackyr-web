import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

/**
 * Hardened Supabase Client:
 * - PKCE OAuth / OTP code exchange flow (strongest SPA protection against token interception)
 * - Short-lived signed JWTs rotated automatically via Supabase refresh tokens
 * - Explicit storageKey isolation
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        storageKey: 'stackyr_auth_session',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Checks live Supabase Auth settings to see whether Google OAuth is enabled.
 * Returns true if enabled, false if disabled or unreachable.
 */
export async function fetchGoogleAuthEnabled() {
  if (!isSupabaseConfigured) return false;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data?.external?.google);
  } catch {
    return false;
  }
}

/**
 * Invokes the Supabase `send-email` Edge Function safely with the active user JWT when signed in.
 * Never throws or blocks user flows if Edge Functions aren't deployed yet.
 */
export async function invokeSendEmail(type, data) {
  if (!supabase) {
    console.warn('[invokeSendEmail] Supabase not configured, skipping email event:', type);
    return { ok: false, skipped: true };
  }
  try {
    const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;

    const { data: res, error } = await supabase.functions.invoke('send-email', {
      body: { type, data, siteUrl },
      ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
    });

    if (error) {
      let detail = error.message || 'Edge Function error';
      try {
        if (error.context && typeof error.context.json === 'function') {
          const body = await error.context.json();
          if (body?.error) detail = body.error;
        }
      } catch {
        // Keep default message if response body is not JSON
      }
      console.warn('[invokeSendEmail] Edge function error:', detail);
      return { ok: false, error: detail };
    }
    return res || { ok: true };
  } catch (err) {
    console.warn('[invokeSendEmail] Graceful fallback:', err?.message || err);
    return { ok: false, error: err };
  }
}

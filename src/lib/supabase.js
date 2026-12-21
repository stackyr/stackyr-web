import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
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
 * Invokes the Supabase `send-email` Edge Function safely.
 * Never throws or blocks user flows if Resend or Edge Functions aren't deployed yet.
 */
export async function invokeSendEmail(type, data) {
  if (!supabase) {
    console.warn('[invokeSendEmail] Supabase not configured, skipping email event:', type);
    return { ok: false, skipped: true };
  }
  try {
    const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const { data: res, error } = await supabase.functions.invoke('send-email', {
      body: { type, data, siteUrl },
    });
    if (error) {
      console.warn('[invokeSendEmail] Edge function warning:', error.message || error);
      return { ok: false, error };
    }
    return res || { ok: true };
  } catch (err) {
    console.warn('[invokeSendEmail] Graceful fallback:', err?.message || err);
    return { ok: false, error: err };
  }
}

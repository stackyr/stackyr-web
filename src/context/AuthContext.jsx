import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext({
  loading: true,
  session: null,
  user: null,
  profile: null,
  role: null,
  isAdmin: false,
  signInWithGoogle: async () => {},
  sendEmailOtp: async () => {},
  verifyEmailOtp: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  const fetchProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('[AuthContext] Error fetching profile:', error);
      setProfile(null);
      return null;
    }
    setProfile(data || null);
    return data || null;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function initAuth() {
      try {
        // Handle ?token_hash=...&type=magiclink/signup/email links cleanly if present
        const params = new URLSearchParams(window.location.search);
        const tokenHash = params.get('token_hash');
        const linkType = params.get('type');
        if (tokenHash && linkType) {
          const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: linkType,
          });
          if (!otpErr && otpData?.session && mounted) {
            setSession(otpData.session);
            await fetchProfile(otpData.session.user.id);
            window.history.replaceState({}, document.title, window.location.pathname);
            if (mounted) setLoading(false);
            return;
          }
        }

        // Handle PKCE ?code=... or implicit #access_token=... callback
        const code = params.get('code');
        if (code) {
          const { data: exData } = await supabase.auth.exchangeCodeForSession(code);
          if (exData?.session && mounted) {
            setSession(exData.session);
            await fetchProfile(exData.session.user.id);
            window.history.replaceState({}, document.title, window.location.pathname);
            if (mounted) setLoading(false);
            return;
          }
        }

        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(initialSession || null);
        if (initialSession?.user?.id) {
          await fetchProfile(initialSession.user.id);
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error('[AuthContext] Init auth error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      if (nextSession?.user?.id) {
        await fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  const signInWithGoogle = async (redirectPath = '/my-orders') => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const redirectTo = `${window.location.origin}${redirectPath}`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw error;
    return data;
  };

  const sendEmailOtp = async (
    email,
    { shouldCreateUser = true, fullName = '', phone = '', location = '' } = {}
  ) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const meta = {};
    if (fullName.trim()) meta.full_name = fullName.trim();
    if (phone.trim()) {
      meta.phone = phone.trim();
      meta.whatsapp = phone.trim();
    }
    if (location.trim()) meta.location = location.trim();

    const { data, error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser,
        ...(Object.keys(meta).length > 0 ? { data: meta } : {}),
        emailRedirectTo: `${window.location.origin}/my-orders`,
      },
    });
    if (error) throw error;
    return data;
  };

  const verifyEmailOtp = async (email, token, { fullName = '', phone = '', location = '' } = {}) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const cleanEmail = email.trim();
    const cleanToken = token.trim();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanLocation = location.trim();

    // Try 'email' first; if user was just created and unconfirmed, fallback to 'signup'
    let res = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    if (res.error) {
      const signupTry = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'signup',
      });
      if (!signupTry.error) {
        res = signupTry;
      }
    }

    if (res.error) throw res.error;
    if (res.data?.user?.id) {
      if (cleanName || cleanPhone || cleanLocation) {
        const patch = {};
        if (cleanName) patch.full_name = cleanName;
        if (cleanPhone) {
          patch.phone = cleanPhone;
          patch.whatsapp = cleanPhone;
        }
        if (cleanLocation) patch.location = cleanLocation;

        const { error: updErr } = await supabase
          .from('user_profiles')
          .update(patch)
          .eq('id', res.data.user.id);

        // Graceful fallback if phone/whatsapp/location columns aren't migrated yet
        if (updErr && cleanName) {
          await supabase
            .from('user_profiles')
            .update({ full_name: cleanName })
            .eq('id', res.data.user.id);
        }
      }
      await fetchProfile(res.data.user.id);
    }
    return res.data;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (session?.user?.id) {
      return fetchProfile(session.user.id);
    }
    return null;
  };

  const role = profile?.role || null;
  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        user: session?.user || null,
        profile,
        role,
        isAdmin,
        signInWithGoogle,
        sendEmailOtp,
        verifyEmailOtp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

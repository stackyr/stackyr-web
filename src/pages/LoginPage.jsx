import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, User, Phone, MapPin, ArrowRight, ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { fetchGoogleAuthEnabled } from '../lib/supabase';
import { isValidEmail, isValidName, isValidPhone, isValidLocation, isValidOtp } from '../lib/validation';
import { BrandMark } from '../components/BrandMark';
import { WaterCard } from '../components/WaterCard';
import { OtpHelpModal } from '../components/OtpHelpModal';

const OTP_LENGTH = 8;

export function LoginPage() {
  const { user, isAdmin, loading: authLoading, signOut, signInWithGoogle, sendEmailOtp, verifyEmailOtp } = useAuth();
  const { settings } = useSiteConfig();
  const notify = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from || '/my-orders';

  const siteMode = settings?.site_mode || 'live';
  const isRestrictedMode = siteMode === 'coming_soon' || siteMode === 'maintenance';
  const restrictedLabel = siteMode === 'maintenance' ? 'Maintenance' : 'Coming Soon';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationText, setLocationText] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(null); // null = checking, true/false
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [otpHelpOpen, setOtpHelpOpen] = useState(false);
  const inputRefs = useRef([]);

  // Check Supabase live auth settings to show/disable Google OAuth dynamically
  useEffect(() => {
    let active = true;
    fetchGoogleAuthEnabled().then((enabled) => {
      if (active) setGoogleEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authErr = search.get('error_description') || hash.get('error_description');
    if (authErr) {
      setErrorMsg(decodeURIComponent(authErr.replace(/\+/g, ' ')));
    }
  }, []);

  // Force login mode whenever site is in Coming Soon / Maintenance mode
  useEffect(() => {
    if (isRestrictedMode && mode === 'register') {
      setMode('login');
    }
  }, [isRestrictedMode, mode]);

  useEffect(() => {
    if (!user || authLoading) return;
    if (isRestrictedMode && !isAdmin) {
      const msg = `Access is restricted to administrators while the site is in ${restrictedLabel} mode.`;
      setErrorMsg(msg);
      notify.error(msg);
      setStep('email');
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      signOut();
      return;
    }
    if (location.state?.from) {
      navigate(location.state.from, { replace: true });
    } else {
      navigate(isAdmin ? '/admin' : '/my-orders', { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin, authLoading, isRestrictedMode, restrictedLabel, navigate, location.state]);

  const handleGoogleSignIn = async () => {
    if (!googleEnabled) return;
    setErrorMsg('');
    setGoogleBusy(true);
    try {
      await signInWithGoogle(redirectPath);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to start Google sign-in.');
      setGoogleBusy(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      const msg = 'Please enter a valid email address (e.g. you@domain.com).';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }

    if (mode === 'register' && isRestrictedMode) {
      const msg = `New registration is paused during ${restrictedLabel} mode.`;
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }

    if (mode === 'register') {
      if (!isValidName(fullName, 2, 100)) {
        const msg = 'Please enter your full name (minimum 2 characters).';
        setErrorMsg(msg);
        notify.error(msg);
        return;
      }
      if (!isValidPhone(phone, { required: true })) {
        const msg = 'Please enter a valid WhatsApp / phone number (7–15 digits).';
        setErrorMsg(msg);
        notify.error(msg);
        return;
      }
      if (!isValidLocation(locationText, 2, 120)) {
        const msg = 'Please enter your city and country.';
        setErrorMsg(msg);
        notify.error(msg);
        return;
      }
    }

    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    const tid = notify.loading(
      mode === 'register' ? 'Creating account & sending verification code...' : 'Checking account & sending code...'
    );
    try {
      await sendEmailOtp(cleanEmail, {
        // Strict register-first: login NEVER creates a brand-new user
        shouldCreateUser: mode === 'register',
        fullName: mode === 'register' ? fullName.trim() : '',
        phone: mode === 'register' ? phone.trim() : '',
        location: mode === 'register' ? locationText.trim() : '',
      });
      setStep('otp');
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      const msg = `We sent an ${OTP_LENGTH}-digit verification code to ${cleanEmail}.`;
      setInfoMsg(msg);
      notify.update(tid, 'success', msg);
      setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err) {
      const raw = String(err?.message || '').toLowerCase();
      if (
        mode === 'login' &&
        (raw.includes('signups not allowed') ||
          raw.includes('user not found') ||
          raw.includes('not found') ||
          raw.includes('no user'))
      ) {
        const msg = 'User not found! Please register first to create your account.';
        setErrorMsg(msg);
        notify.update(tid, 'error', msg);
      } else {
        const msg = err?.message || 'Failed to send verification code.';
        setErrorMsg(msg);
        notify.update(tid, 'error', msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (codeOverride) => {
    const token = (codeOverride || otpDigits.join('')).trim();
    if (!isValidOtp(token, OTP_LENGTH)) {
      const msg = `Please enter the full ${OTP_LENGTH}-digit verification code.`;
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    setErrorMsg('');
    setBusy(true);
    const tid = notify.loading('Verifying code...');
    try {
      await verifyEmailOtp(email, token, {
        fullName: mode === 'register' ? fullName : '',
        phone: mode === 'register' ? phone : '',
        location: mode === 'register' ? locationText : '',
      });
      if (!isRestrictedMode) {
        notify.update(
          tid,
          'success',
          mode === 'register' ? 'Account created & verified!' : 'Signed in successfully!'
        );
      } else {
        notify.dismiss?.(tid);
      }
    } catch (err) {
      const msg = err?.message || 'Invalid or expired verification code. Please try again.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleDigitChange = (idx, value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[idx] = '';
      setOtpDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      const slice = cleaned.slice(0, OTP_LENGTH);
      if (slice.length === OTP_LENGTH) {
        for (let i = 0; i < OTP_LENGTH; i++) next[i] = slice[i];
      } else {
        for (let i = 0; i < idx; i++) next[i] = otpDigits[i];
        for (let i = 0; i < slice.length && idx + i < OTP_LENGTH; i++) {
          next[idx + i] = slice[i];
        }
      }
      setOtpDigits(next);
      const focusIdx = Math.min(OTP_LENGTH - 1, slice.length === OTP_LENGTH ? OTP_LENGTH - 1 : idx + slice.length - 1);
      setTimeout(() => inputRefs.current[focusIdx]?.focus(), 0);
      if (next.every((d) => d !== '')) {
        handleVerifyOtp(next.join(''));
      }
      return;
    }

    const next = [...otpDigits];
    next[idx] = cleaned;
    setOtpDigits(next);
    if (idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    } else if (next.every((d) => d !== '')) {
      handleVerifyOtp(next.join(''));
    }
  };

  const handleDigitKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  return (
    <div className="relative min-h-[100dvh] sm:h-[100dvh] flex flex-col justify-between bg-[var(--bg)] px-4 py-3.5 sm:py-5 overflow-x-hidden sm:overflow-hidden">
      <div className="peelo-hero-glow" aria-hidden="true" />

      <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between shrink-0">
        <Link to="/">
          <BrandMark />
        </Link>
        <Link
          to="/"
          className="p-btn py-1.5 px-3.5 text-[13px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Site</span>
        </Link>
      </div>

      <motion.div
        layout
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.2, 0.8, 0.2, 1] }}
        className={`relative z-10 w-full mx-auto my-3 sm:my-4 transition-[max-width] duration-300 ${
          mode === 'register' && step === 'email' ? 'max-w-[560px]' : 'max-w-md'
        }`}
      >
        <WaterCard variant="lg" interactive={false} className="p-5 sm:p-7 gap-3.5 sm:gap-4">
          <div className="text-center flex flex-col items-center gap-1.5">
            <span className="peelo-pill !py-1 !px-3 !text-[12px]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#ff5a00]" />
              <span>{isRestrictedMode ? 'Restricted · Admin Only' : 'Passwordless Portal'}</span>
            </span>
            <h1 className="font-serif font-normal text-[26px] sm:text-[31px] leading-[1.12] text-[var(--text)] mt-0.5">
              {isRestrictedMode
                ? 'Admin Access'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Sign in to'}{' '}
              {!isRestrictedMode && mode === 'login' && (
                <span className="text-[#ff5a00]">{settings?.site_name || 'Portal'}</span>
              )}
            </h1>
            <p className="text-[13.5px] text-[var(--muted)] leading-snug">
              {isRestrictedMode
                ? `Site is currently in ${restrictedLabel} mode. Only administrators can sign in.`
                : mode === 'register'
                  ? 'Quick email OTP registration to place orders and track builds.'
                  : 'View your orders, live build milestones, and quotes in one place.'}
            </p>
          </div>

          {/* Sliding Sign In / Create Account Tab Switcher (hidden during Coming Soon / Maintenance) */}
          {step === 'email' && !isRestrictedMode && (
            <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--bg-elev)] border border-[var(--line)]">
              {[
                { key: 'login', label: 'Sign In' },
                { key: 'register', label: 'Register' },
              ].map((tab) => {
                const active = mode === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setMode(tab.key);
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className={`relative py-1.5 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
                      active ? 'text-[#140800] font-semibold' : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00]"
                      />
                    )}
                    <span className="relative z-[1]">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-2.5 text-[13.5px] flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 break-words">{errorMsg}</span>
              {!isRestrictedMode && mode === 'login' && errorMsg.toLowerCase().includes('user not found') && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="text-[12.5px] font-semibold text-[#ff8a3d] underline cursor-pointer shrink-0"
                >
                  Register now →
                </button>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 text-[14px] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Google OAuth — dynamically synced with live Supabase Auth settings */}
          {!isRestrictedMode && googleEnabled === true && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleBusy || busy}
                className="p-btn w-full py-3.5 disabled:opacity-60"
              >
                {googleBusy ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-[var(--line)]" />
                <span className="px-3 text-[12px] text-[var(--dim)] whitespace-nowrap">
                  or Email OTP
                </span>
                <div className="w-full border-t border-[var(--line)]" />
              </div>
            </>
          )}

          {step === 'email' ? (
            <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
              {mode === 'register' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-[var(--muted)]">Full Name *</span>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="glass-input w-full pl-9 pr-3 py-2.5 text-[14px]"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-[var(--muted)]">WhatsApp / Phone *</span>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="glass-input w-full pl-9 pr-3 py-2.5 text-[14px]"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-[var(--muted)]">Email Address *</span>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="glass-input w-full pl-9 pr-3 py-2.5 text-[14px]"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[12px] font-medium text-[var(--muted)]">Location (City, Country) *</span>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={locationText}
                        onChange={(e) => setLocationText(e.target.value)}
                        placeholder="Kolkata, India"
                        className="glass-input w-full pl-9 pr-3 py-2.5 text-[14px]"
                      />
                    </div>
                  </label>
                </div>
              ) : (
                <label className="flex flex-col gap-1">
                  <span className="text-[12.5px] font-medium text-[var(--muted)]">Email Address</span>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[var(--dim)] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="glass-input w-full pl-11 pr-4 py-2.5 text-[15px]"
                    />
                  </div>
                </label>
              )}

              <button
                type="submit"
                disabled={
                  busy ||
                  !email.trim() ||
                  (mode === 'register' && (!fullName.trim() || !phone.trim() || !locationText.trim()))
                }
                className="p-btn p-btn-primary w-full py-2.5 mt-0.5 disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>
                  {mode === 'register' ? 'Create Account & Send Code' : `Send ${OTP_LENGTH}-Digit Code`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!isRestrictedMode && (
                <p className="text-center text-[12.5px] text-[var(--muted)]">
                  {mode === 'register' ? 'Already have an account? ' : 'New here? '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'register' ? 'login' : 'register');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-[#ff8a3d] font-semibold hover:underline cursor-pointer"
                  >
                    {mode === 'register' ? 'Sign In' : 'Create an account'}
                  </button>
                </p>
              )}
            </form>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-medium text-[var(--text)]">
                  Enter {OTP_LENGTH}-Digit OTP
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setInfoMsg('');
                    setErrorMsg('');
                  }}
                  className="text-[13px] font-medium text-[#ff8a3d] hover:underline cursor-pointer"
                >
                  Change email
                </button>
              </div>

              <div className="grid grid-cols-8 gap-1 sm:gap-2 w-full">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={OTP_LENGTH}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="glass-input w-full min-w-0 px-0 h-11 sm:h-12 text-center font-mono text-[16px] sm:text-[18px] font-semibold"
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleVerifyOtp()}
                disabled={busy || otpDigits.join('').length !== OTP_LENGTH}
                className="p-btn p-btn-primary w-full py-3.5 disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Verify &amp; Sign In</span>
              </button>

              <button
                type="button"
                onClick={async (e) => {
                  await handleSendOtp(e);
                  setOtpHelpOpen(true);
                }}
                disabled={busy}
                className="text-[13.5px] font-medium text-[var(--muted)] hover:text-[#ff8a3d] text-center cursor-pointer transition-colors"
              >
                Didn’t receive the code? Resend OTP
              </button>

              <p className="rounded-xl bg-[var(--bg-elev)] border border-[var(--line)] px-3.5 py-2 text-[12px] text-[var(--muted)] text-center leading-snug">
                Can’t find it? Check your <strong className="text-[var(--text)]">Spam / Junk</strong> folder and tap <strong className="text-[#ff8a3d]">Report as Not Spam</strong>.
              </p>
            </div>
          )}

          {/* Subtle dynamic note when Google OAuth is disabled in Supabase */}
          {!isRestrictedMode && googleEnabled === false && (
            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-center gap-2 text-[12.5px] text-[var(--dim)]">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--dim)]" />
              <span>Google Sign-In · Coming Soon</span>
            </div>
          )}
        </WaterCard>
      </motion.div>

      <div className="relative z-10 text-center text-[13px] text-[var(--dim)]">
        {settings?.footer_text || ''}
      </div>

      <OtpHelpModal
        open={otpHelpOpen}
        email={email}
        onClose={() => setOtpHelpOpen(false)}
      />
    </div>
  );
}

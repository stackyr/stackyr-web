import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sun,
  Moon,
  Wrench,
  Sparkles,
  Mail,
  CheckCircle2,
  Loader2,
  Lock,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { isValidEmail } from '../lib/validation';
import { BrandMark } from '../components/BrandMark';

function computeTimeLeft(targetIso) {
  if (!targetIso) return null;
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return null;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function ComingSoonPage({ mode = 'coming_soon' }) {
  const { settings } = useSiteConfig();
  const { theme, toggleTheme } = useTheme();
  const notify = useToast();

  const isMaintenance = mode === 'maintenance';
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(settings?.launch_at));

  useEffect(() => {
    setTimeLeft(computeTimeLeft(settings?.launch_at));
    if (!settings?.launch_at) return undefined;
    const id = setInterval(() => {
      setTimeLeft(computeTimeLeft(settings.launch_at));
    }, 1000);
    return () => clearInterval(id);
  }, [settings?.launch_at]);

  const title = useMemo(() => {
    const custom = (settings?.maintenance_title || '').trim();
    if (custom) return custom;
    return isMaintenance ? "We'll be right back" : 'Something big is stacking';
  }, [settings?.maintenance_title, isMaintenance]);

  const titleParts = useMemo(() => {
    const words = title.split(/\s+/).filter(Boolean);
    if (words.length <= 2) return { first: words[0] || title, second: words.slice(1).join(' ') };
    const split = Math.ceil(words.length / 2);
    return {
      first: words.slice(0, split).join(' '),
      second: words.slice(split).join(' '),
    };
  }, [title]);

  const message = useMemo(() => {
    const custom = (settings?.maintenance_message || '').trim();
    if (custom) return custom;
    return isMaintenance
      ? 'We are performing scheduled upgrades to make everything faster, sharper, and more reliable. Thanks for your patience — we will be back online shortly.'
      : 'We are putting the finishing touches on our new digital experience. Leave your email below and be the first to know the moment we launch.';
  }, [settings?.maintenance_message, isMaintenance]);

  const notifyEnabled = !isMaintenance && settings?.notify_enabled !== false;

  const formattedLaunch = useMemo(() => {
    if (!settings?.launch_at) return '';
    const d = new Date(settings.launch_at);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [settings?.launch_at]);

  const handleNotify = async (e) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!isValidEmail(cleaned)) {
      const msg = 'Please enter a valid email address.';
      setErrMsg(msg);
      notify.error(msg);
      return;
    }
    setSending(true);
    setErrMsg('');
    const tid = notify.loading('Adding you to launch alerts...');
    try {
      if (supabase) {
        const payload = {
          name: 'Launch Waitlist',
          email: cleaned,
          phone: '',
          message: `Joined ${isMaintenance ? 'maintenance return' : 'Coming Soon launch'} notification list.`,
        };
        const { error: dbErr } = await supabase.from('contact_messages').insert(payload);
        if (dbErr) throw dbErr;
        await invokeSendEmail('contact_submitted', payload);
      }
      setSubscribed(true);
      setEmail('');
      notify.update(tid, 'success', 'You are on the list! We will email you on launch.');
    } catch (err) {
      const msg = err?.message || 'Unable to save email right now. Please try again.';
      setErrMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between bg-[var(--bg)] text-[var(--text)] overflow-hidden transition-colors duration-200">
      {/* Ambient Warm Halo & Dot Grid */}
      <div className="peelo-hero-glow" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.06] dark:opacity-[0.075]"
        style={{
          backgroundImage: 'radial-gradient(var(--text) 1.2px, transparent 1.3px)',
          backgroundSize: '26px 26px',
          WebkitMaskImage: 'radial-gradient(72% 62% at 50% 42%, #000, transparent)',
          maskImage: 'radial-gradient(72% 62% at 50% 42%, #000, transparent)',
        }}
      />

      {/* Soft Floating Accent Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -left-24 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255, 90, 0, 0.35), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/4 -right-32 w-[380px] h-[380px] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255, 138, 61, 0.35), transparent 70%)' }}
      />

      {/* Clean Top Bar */}
      <header className="relative z-10 peelo-container h-[76px] sm:h-[88px] flex items-center justify-between gap-4">
        <div className="shrink-0">
          <BrandMark />
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--text)] hover:border-[var(--line-hover)] cursor-pointer transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Centered Showcase */}
      <main className="relative z-10 peelo-container flex-1 flex flex-col items-center justify-center text-center py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
          className="w-full max-w-3xl flex flex-col items-center gap-6 sm:gap-7"
        >
          {/* Mode Status Pill */}
          <span className="peelo-pill !px-4 !py-1.5">
            <span className="peelo-dot" />
            {isMaintenance ? (
              <Wrench className="w-3.5 h-3.5 text-[#ff8a3d]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#ff8a3d]" />
            )}
            <span className="font-medium tracking-wide uppercase text-[11.5px] sm:text-[12px]">
              {isMaintenance ? 'Scheduled Maintenance' : 'Launching Soon'}
            </span>
          </span>

          {/* Distinct Icon Badge for Maintenance */}
          {isMaintenance && (
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.45 }}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-[#ff8a3d]/20 to-[#ff5a00]/10 border border-[#ff5a00]/35 flex items-center justify-center text-[#ff5a00] shadow-[0_18px_45px_-18px_rgba(255,90,0,0.6)]"
            >
              <Wrench className="w-8 h-8 sm:w-9 sm:h-9 animate-pulse" />
            </motion.div>
          )}

          {/* Headline */}
          <div className="flex flex-col items-center gap-3.5">
            {isMaintenance ? (
              <h1 className="font-serif font-normal text-[clamp(2.4rem,7vw,5rem)] leading-[1.05] tracking-[-0.025em] text-[var(--text)] text-balance">
                {titleParts.first}{' '}
                {titleParts.second && <span className="text-[#ff5a00]">{titleParts.second}</span>}
              </h1>
            ) : (
              <>
                <h1 className="font-sans font-extrabold uppercase text-[clamp(2.65rem,9vw,6.8rem)] leading-[0.88] tracking-[-0.035em] text-[var(--text)] text-balance" style={{ fontVariationSettings: '"wdth" 78, "opsz" 96' }}>
                  <span>{titleParts.first}</span>
                  {titleParts.second && (
                    <>
                      <br />
                      <span className="text-[#ff5a00]">{titleParts.second}</span>
                    </>
                  )}
                </h1>
                {settings?.tagline && (
                  <p className="font-serif text-[clamp(1.25rem,2.6vw,1.95rem)] text-[var(--text)]/90 tracking-[-0.015em]">
                    {settings.tagline}
                  </p>
                )}
              </>
            )}

            <p className="max-w-[560px] text-[15.5px] sm:text-[17.5px] text-[var(--muted)] leading-relaxed text-balance">
              {message}
            </p>
          </div>

          {/* Live Countdown Timer (if launch_at is configured & in the future) */}
          {timeLeft && (
            <div className="w-full max-w-lg grid grid-cols-4 gap-2.5 sm:gap-3.5 pt-1">
              {[
                { label: 'Days', value: timeLeft.days },
                { label: 'Hours', value: timeLeft.hours },
                { label: 'Mins', value: timeLeft.minutes },
                { label: 'Secs', value: timeLeft.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-2xl sm:rounded-3xl bg-[var(--card)] border border-[var(--line)] py-3.5 sm:py-5 px-2 flex flex-col items-center gap-1 shadow-[0_14px_34px_-20px_rgba(0,0,0,0.5)]"
                >
                  <span className="font-serif text-[clamp(1.65rem,4.5vw,2.75rem)] leading-none tabular-nums text-[var(--text)]">
                    {String(unit.value).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest text-[var(--dim)]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {!timeLeft && formattedLaunch && isMaintenance && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--card)] border border-[var(--line)] text-[13px] text-[var(--muted)]">
              <Clock className="w-4 h-4 text-[#ff8a3d]" />
              <span>Expected back: <strong className="text-[var(--text)]">{formattedLaunch}</strong></span>
            </div>
          )}

          {/* Waitlist Email Capture (Coming Soon Mode) */}
          {notifyEnabled && (
            <div className="w-full max-w-md pt-2">
              {subscribed ? (
                <div className="rounded-3xl bg-emerald-500/10 border border-emerald-500/30 px-5 py-4 flex items-center justify-center gap-2.5 text-emerald-500 dark:text-emerald-300 text-[14.5px] font-medium">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>You’re on the early-access list. Watch your inbox!</span>
                </div>
              ) : (
                <form
                  onSubmit={handleNotify}
                  noValidate
                  className="flex flex-col sm:flex-row gap-2.5 p-1.5 rounded-3xl sm:rounded-full bg-[var(--card)] border border-[var(--line)] shadow-[0_18px_45px_-22px_rgba(0,0,0,0.55)]"
                >
                  <label htmlFor="coming-soon-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="coming-soon-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errMsg) setErrMsg('');
                    }}
                    placeholder="Enter your email for launch access"
                    autoComplete="email"
                    className="flex-1 min-w-0 bg-transparent px-4 py-3 text-[15px] text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="p-btn p-btn-primary px-6 py-3 shrink-0 disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Notify Me</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
              {errMsg && (
                <p className="mt-2 text-[13px] text-rose-400">{errMsg}</p>
              )}
            </div>
          )}

          {/* Direct Contact Pill (especially helpful on Maintenance Mode) */}
          {settings?.contact_email && (
            <a
              href={`mailto:${settings.contact_email}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--line)] bg-[var(--card)]/70 text-[13.5px] text-[var(--muted)] hover:text-[#ff8a3d] hover:border-[#ff5a00]/40 transition-colors mt-1"
            >
              <Mail className="w-4 h-4 text-[#ff8a3d]" />
              <span>{settings.contact_email}</span>
            </a>
          )}
        </motion.div>
      </main>

      {/* Minimal Footer with Ultra-Discreet Admin Login Icon */}
      <footer className="relative z-10 peelo-container py-5 flex items-center justify-between gap-4 border-t border-[var(--line)]/40">
        <span className="text-[12.5px] text-[var(--dim)] truncate">
          {settings?.footer_text || `© ${new Date().getFullYear()} ${settings?.site_name || 'STACKYR Web'}`}
        </span>

        {/* Tiny discreet login icon so regular clients barely notice it */}
        <Link
          to="/login"
          title="Portal"
          aria-label="Portal"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--dim)] opacity-25 hover:opacity-80 hover:text-[#ff8a3d] hover:bg-[var(--card)] transition-all duration-200 shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
        </Link>
      </footer>
    </div>
  );
}

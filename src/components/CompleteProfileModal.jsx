import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Phone, MapPin, Loader2, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { isValidPhone, isValidLocation, sanitizeText } from '../lib/validation';

const DISMISS_KEY = 'stackyr_phone_prompt_snoozed_v1';

/**
 * Prompts signed-in users (especially after Google OAuth login/register)
 * to add their WhatsApp / phone number if missing from user_profiles.
 */
export function CompleteProfileModal() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const { settings } = useSiteConfig();
  const notify = useToast();
  const { pathname } = useLocation();

  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [locationText, setLocationText] = useState('');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const missingPhone = Boolean(
    user &&
      profile &&
      !String(profile.whatsapp || profile.phone || '').trim()
  );

  const isEligibleRoute =
    pathname !== '/login' &&
    ((settings?.site_mode || 'live') === 'live' || profile?.role === 'admin');

  useEffect(() => {
    if (loading || !missingPhone || !isEligibleRoute) {
      setOpen(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(`${DISMISS_KEY}_${user.id}`)) {
        return;
      }
    } catch {
      // ignore storage errors
    }
    setPhone(profile?.whatsapp || profile?.phone || '');
    setLocationText(profile?.location || '');
    const timer = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(timer);
  }, [loading, missingPhone, isEligibleRoute, user?.id, profile?.whatsapp, profile?.phone, profile?.location]);

  const handleDismiss = () => {
    setOpen(false);
    if (user?.id) {
      try {
        window.sessionStorage.setItem(`${DISMISS_KEY}_${user.id}`, '1');
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase || !user?.id) return;
    if (!isValidPhone(phone, { required: true })) {
      setErrMsg('Please enter a valid WhatsApp / phone number (7–15 digits).');
      return;
    }
    if (locationText.trim() && !isValidLocation(locationText, 2, 120)) {
      setErrMsg('Please enter a valid city/country or leave it blank.');
      return;
    }

    setErrMsg('');
    setSaving(true);
    const tid = notify.loading('Saving your contact details...');
    try {
      const cleanPhone = sanitizeText(phone, 30);
      const cleanLocation = sanitizeText(locationText, 120);
      const patch = {
        phone: cleanPhone,
        whatsapp: cleanPhone,
        ...(cleanLocation ? { location: cleanLocation } : {}),
      };

      const { error } = await supabase
        .from('user_profiles')
        .update(patch)
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      setOpen(false);
      notify.update(tid, 'success', 'WhatsApp / phone number saved to your profile!');
    } catch (err) {
      const msg = err?.message || 'Unable to save phone number right now.';
      setErrMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.form
            onSubmit={handleSave}
            role="dialog"
            aria-modal="true"
            aria-label="Add Phone Number"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 w-full max-w-md rounded-[26px] bg-[var(--card)] border border-[#ff5a00]/40 p-5 sm:p-6 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.8)] flex flex-col gap-4"
          >
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Remind me later"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ff8a3d] to-[#ff5a00] text-[#140800] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-[22px] leading-tight text-[var(--text)]">
                  Add Your Phone Number
                </h2>
                <p className="text-[13px] text-[var(--muted)] mt-0.5 leading-snug">
                  Welcome{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}! Add your WhatsApp / phone number so we can send order quotes &amp; live updates fast.
                </p>
              </div>
            </div>

            {errMsg && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 px-3.5 py-2 text-[12.5px]">
                {errMsg}
              </div>
            )}

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">WhatsApp / Phone Number *</span>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errMsg) setErrMsg('');
                    }}
                    placeholder="+91 98765 43210"
                    className="glass-input w-full pl-10 pr-4 py-2.5 text-[14.5px]"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">City / Country (Optional)</span>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[var(--dim)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="Kolkata, India"
                    className="glass-input w-full pl-10 pr-4 py-2.5 text-[14.5px]"
                  />
                </div>
              </label>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="submit"
                disabled={saving || !phone.trim()}
                className="p-btn p-btn-primary w-full py-2.5 disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Number'}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="text-[12.5px] text-[var(--muted)] hover:text-[var(--text)] py-1 cursor-pointer transition-colors"
              >
                Remind me later
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

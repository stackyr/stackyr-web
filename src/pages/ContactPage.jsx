import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Clock, MessageCircle, Send, CheckCircle2, Loader2 } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { isValidEmail, isValidName, isValidPhone, sanitizeText } from '../lib/validation';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { WaterCard } from '../components/WaterCard';

export function ContactPage() {
  const { settings, getPage } = useSiteConfig();
  const notify = useToast();
  const page = getPage('contact');
  const content = page?.content_json || {};

  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (page?.seo_title) document.title = page.seo_title;
  }, [page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) {
      const msg = 'Supabase is not configured yet.';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    if (!isValidName(form.name)) {
      const msg = 'Please enter your full name (minimum 2 characters).';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    if (!isValidEmail(form.email)) {
      const msg = 'Please enter a valid email address.';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    if (!isValidPhone(form.phone)) {
      const msg = 'Please enter a valid phone / WhatsApp number (7–15 digits).';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    if (sanitizeText(form.message, 2000).length < 5) {
      const msg = 'Please write a short message (minimum 5 characters).';
      setErrorMsg(msg);
      notify.error(msg);
      return;
    }
    setSending(true);
    setErrorMsg('');
    const tid = notify.loading('Sending your message...');
    try {
      const payload = {
        name: sanitizeText(form.name, 100),
        email: form.email.trim().toLowerCase(),
        phone: sanitizeText(form.phone, 30),
        message: sanitizeText(form.message, 2000),
      };
      const { error } = await supabase.from('contact_messages').insert(payload);
      if (error) throw error;

      await invokeSendEmail('contact_submitted', payload);
      setSent(true);
      setForm({ name: '', email: '', phone: '', message: '' });
      notify.update(tid, 'success', 'Message sent! Our team will reply shortly.');
    } catch (err) {
      const msg = err?.message || 'Failed to send message.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSending(false);
    }
  };

  const whatsappClean = (settings?.whatsapp || '').replace(/[^\d]/g, '');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-2xl mx-auto flex flex-col items-center gap-4"
      >
        {content.badge && (
          <span className="cut-badge btn-glass px-4 py-1.5 font-label text-label-md text-orange-600 dark:text-orange-300">
            {content.badge}
          </span>
        )}
        <h1 className="peelo-h2">
          {content.headline || page?.title || 'Contact Us'}
        </h1>
        {content.subheadline && (
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {content.subheadline}
          </p>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside className="lg:col-span-5 flex flex-col gap-5">
          <WaterCard variant="lg" interactive={false} className="p-6 sm:p-7 gap-5">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
              Direct Channels
            </h2>

            {settings?.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="flex items-start gap-3.5 group">
                <div className="drop-orb w-10 h-10 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-on-surface-variant">Email</p>
                  <p className="font-mono text-body-sm group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                    {settings.contact_email}
                  </p>
                </div>
              </a>
            )}

            {settings?.phone && (
              <div className="flex items-start gap-3.5">
                <div className="drop-orb w-10 h-10 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-on-surface-variant">Phone</p>
                  <p className="font-mono text-body-sm">{settings.phone}</p>
                </div>
              </div>
            )}

            {settings?.address && (
              <div className="flex items-start gap-3.5">
                <div className="drop-orb w-10 h-10 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-on-surface-variant">Studio Address</p>
                  <p className="font-body text-body-sm">{settings.address}</p>
                </div>
              </div>
            )}

            {settings?.working_hours && (
              <div className="flex items-start gap-3.5">
                <div className="drop-orb w-10 h-10 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-label text-label-sm text-light-on-surface-variant">Working Hours</p>
                  <p className="font-body text-body-sm">{settings.working_hours}</p>
                </div>
              </div>
            )}

            {whatsappClean && (
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noreferrer"
                className="cut-btn btn-glass mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 text-emerald-700 dark:text-emerald-300 font-label text-label-md"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>
            )}
          </WaterCard>

          {page?.content_markdown && (
            <WaterCard interactive={false} className="p-6">
              <MarkdownRenderer content={page.content_markdown} />
            </WaterCard>
          )}
        </aside>

        <WaterCard variant="lg" interactive={false} className="lg:col-span-7 p-6 sm:p-9">
          {sent ? (
            <div className="py-10 text-center flex flex-col items-center gap-4">
              <div className="cut-badge w-14 h-14 bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="font-headline text-headline-md">Message Received!</h2>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                Thanks for reaching out. We sent a confirmation email and will respond within 1 business day.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="cut-badge btn-glass px-5 py-2.5 text-orange-600 dark:text-orange-300 font-label text-label-md cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                Send a Direct Message
              </h2>

              {errorMsg && (
                <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 px-4 py-3 text-body-sm">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Morgan"
                    className="glass-input px-4 py-3"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md">Email Address *</span>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alex@company.com"
                    className="glass-input px-4 py-3"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Phone / WhatsApp (Optional)</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (415) 000-0000"
                  className="glass-input px-4 py-3"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Your Message *</span>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your project, timeline, or question..."
                  className="glass-input px-4 py-3"
                />
              </label>

              <button
                type="submit"
                disabled={sending}
                className="cut-btn btn-liquid inline-flex items-center justify-center gap-2 px-7 py-3.5 font-label text-label-lg w-fit disabled:opacity-60 cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Send Message</span>
              </button>
            </form>
          )}
        </WaterCard>
      </div>
    </div>
  );
}

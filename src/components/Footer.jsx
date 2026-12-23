import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { isValidEmail, sanitizeSafeUrl } from '../lib/validation';

export function Footer() {
  const { settings, services, pagesList } = useSiteConfig();
  const notify = useToast();
  const [email, setEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [sending, setSending] = useState(false);

  const activeServices = services.filter((s) => s.is_active !== false).slice(0, 4);
  const legalSlugs = ['privacy-policy', 'terms', 'refund-policy', 'cookies'];
  const legalPages = legalSlugs
    .map((slug) => pagesList.find((p) => p.slug === slug))
    .filter((p) => p && p.is_published !== false);

  const socialLinks = Array.isArray(settings?.social_links) ? settings.social_links : [];

  const handleQuickJoin = async (e) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!isValidEmail(cleaned)) {
      const msg = 'Enter an email address like you@company.com.';
      setStatusMsg(msg);
      notify.error(msg);
      return;
    }
    setSending(true);
    setStatusMsg('');
    const tid = notify.loading('Adding your email...');
    try {
      if (supabase) {
        const payload = {
          name: 'Quick Project Lead',
          email: cleaned,
          phone: '',
          message: 'Requested project scope callback from footer.',
        };
        await supabase.from('contact_messages').insert(payload);
        await invokeSendEmail('contact_submitted', payload);
      }
      const msg = 'You’re on the list — watch your inbox for a quick reply.';
      setStatusMsg(msg);
      notify.update(tid, 'success', msg);
      setEmail('');
    } catch {
      const msg = 'Thanks! Reach us directly at ' + (settings?.contact_email || 'our contact page') + '.';
      setStatusMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <footer id="contact" className="relative overflow-hidden border-t border-[var(--line)]/60">
      <div className="peelo-foot-glow" aria-hidden="true" />

      <div className="peelo-container relative z-[1] pt-24 sm:pt-28 pb-10 flex flex-col gap-9">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-8">
          {/* Left CTA & Quick Email Lead Capture */}
          <div className="flex-1 flex flex-col gap-4 pb-2 lg:pb-8">
            <h2 className="peelo-h2 max-w-[480px]">
              Your next build is a sentence away
            </h2>
            <p className="text-[var(--muted)] max-w-[430px] leading-relaxed">
              {settings?.tagline
                ? `${settings.tagline}. Leave your email for scope updates and priority launch slots.`
                : 'Leave your email for scope updates, transparent pricing, and priority launch slots.'}
            </p>

            <form
              onSubmit={handleQuickJoin}
              noValidate
              className="flex flex-col sm:flex-row gap-2 max-w-[450px] mt-2"
            >
              <label htmlFor="footer-lead-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                className="flex-1 min-w-0 px-5 py-3 rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--text)] placeholder:text-[var(--dim)] text-[15.5px] focus:outline-none focus:border-[#ff5a00] transition-colors"
              />
              <button
                type="submit"
                disabled={sending}
                className="p-btn p-btn-primary px-7 shrink-0 disabled:opacity-60"
              >
                <span>{sending ? 'Sending...' : 'Join'}</span>
              </button>
            </form>

            <p className="text-[14px] text-[#ff8a3d] min-h-[20px]" aria-live="polite">
              {statusMsg}
            </p>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-4 pt-1">
                {socialLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={sanitizeSafeUrl(link.url) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[14px] text-[var(--text)] opacity-55 hover:opacity-100 hover:text-[#ff8a3d] transition-all py-1"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Right Link Columns (matching Peelo 2-3 clean columns) */}
          <div className="flex flex-wrap sm:flex-nowrap gap-12 sm:gap-20">
            <nav aria-label="Services" className="flex flex-col gap-1">
              <h4 className="text-[14px] font-medium text-[var(--dim)] py-1 pb-3">Services</h4>
              {activeServices.map((srv) => (
                <Link
                  key={srv.id}
                  to={`/order?service=${encodeURIComponent(srv.slug)}`}
                  className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors"
                >
                  {srv.title}
                </Link>
              ))}
              <Link
                to="/services"
                className="py-1 text-[16px] text-[#ff8a3d] hover:text-[#ff5a00] transition-colors"
              >
                All packages
              </Link>
            </nav>

            <nav aria-label="Explore" className="flex flex-col gap-1">
              <h4 className="text-[14px] font-medium text-[var(--dim)] py-1 pb-3">Studio</h4>
              <Link to="/" className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors">
                Home
              </Link>
              <Link to="/order" className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors">
                AI Order Studio
              </Link>
              <Link to="/track" className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors">
                Track Order
              </Link>
              <Link to="/about" className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors">
                About
              </Link>
              <Link to="/contact" className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors">
                Contact
              </Link>
            </nav>

            {legalPages.length > 0 && (
              <nav aria-label="Legal" className="flex flex-col gap-1">
                <h4 className="text-[14px] font-medium text-[var(--dim)] py-1 pb-3">Legal</h4>
                {legalPages.map((page) => (
                  <Link
                    key={page.slug}
                    to={`/${page.slug}`}
                    className="py-1 text-[16px] text-[var(--text)] hover:text-[#ff8a3d] transition-colors"
                  >
                    {page.title}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>

        <div className="h-px bg-[var(--text)]/10" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] text-[var(--muted)]">
          <span>
            {settings?.footer_text || `© ${new Date().getFullYear()} ${settings?.site_name || 'STACKYR Web'}`}
          </span>
          {settings?.contact_email && (
            <a
              href={`mailto:${settings.contact_email}`}
              className="hover:text-[#ff8a3d] transition-colors"
            >
              {settings.contact_email}
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}

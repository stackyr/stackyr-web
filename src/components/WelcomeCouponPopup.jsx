import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Copy, Check, Sparkles, ArrowRight, Tag } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

export function WelcomeCouponPopup() {
  const { popupCoupon, settings } = useSiteConfig();
  const { formatPrice } = useCurrency();
  const notify = useToast();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isPublicPage =
    !pathname.startsWith('/admin') &&
    pathname !== '/login' &&
    pathname !== '/order' &&
    (settings?.site_mode || 'live') === 'live';

  useEffect(() => {
    if (!popupCoupon?.code || !isPublicPage) {
      setOpen(false);
      return undefined;
    }
    const key = `stackyr_popup_seen_${popupCoupon.code.toUpperCase()}`;
    try {
      if (window.localStorage.getItem(key)) return undefined;
    } catch {
      // ignore storage errors
    }

    const timer = setTimeout(() => setOpen(true), 1600);
    return () => clearTimeout(timer);
  }, [popupCoupon, isPublicPage]);

  const dismiss = () => {
    setOpen(false);
    if (popupCoupon?.code) {
      try {
        window.localStorage.setItem(`stackyr_popup_seen_${popupCoupon.code.toUpperCase()}`, '1');
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleCopy = async () => {
    if (!popupCoupon?.code) return;
    try {
      await navigator.clipboard.writeText(popupCoupon.code);
      setCopied(true);
      notify.success(`Coupon ${popupCoupon.code} copied!`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify.info(`Code: ${popupCoupon.code}`);
    }
  };

  if (!popupCoupon) return null;

  const badgeText =
    popupCoupon.discount_type === 'percent'
      ? `${Number(popupCoupon.discount_value)}% OFF`
      : `${formatPrice(popupCoupon.discount_value)} OFF`;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismiss}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={popupCoupon.title || 'Special Welcome Offer'}
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md rounded-[28px] bg-[var(--card)] border border-[#ff5a00]/40 p-6 sm:p-8 text-center shadow-[0_32px_80px_-20px_rgba(255,90,0,0.45)] overflow-hidden"
          >
            {/* Ambient Top Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[340px] h-[200px] opacity-60 blur-3xl"
              style={{ background: 'radial-gradient(circle, rgba(255,90,0,0.5), transparent 70%)' }}
            />

            <button
              type="button"
              onClick={dismiss}
              aria-label="Close offer"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative z-10 flex flex-col items-center gap-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/35 text-[#ff8a3d] text-[12px] font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Exclusive Offer</span>
              </span>

              <div className="font-sans font-extrabold text-[46px] sm:text-[54px] leading-none tracking-[-0.03em] text-[#ff5a00]">
                {badgeText}
              </div>

              <div className="flex flex-col gap-1.5">
                <h2 className="font-serif text-[26px] sm:text-[30px] leading-tight text-[var(--text)]">
                  {popupCoupon.title || 'Welcome to ' + (settings?.site_name || 'STACKYR Web')}
                </h2>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                  {popupCoupon.description ||
                    'Apply this limited-time code during your project brief and unlock instant savings.'}
                </p>
              </div>

              {/* Copyable Code Pill */}
              <button
                type="button"
                onClick={handleCopy}
                className="w-full rounded-2xl border border-dashed border-[#ff5a00]/60 bg-[var(--bg-elev)] hover:bg-[#ff5a00]/10 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2 font-mono text-[16px] font-bold tracking-wider text-[var(--text)]">
                  <Tag className="w-4 h-4 text-[#ff5a00]" />
                  {popupCoupon.code}
                </span>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#ff8a3d]">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </button>

              {popupCoupon.min_order_amount > 0 && (
                <p className="text-[12px] text-[var(--dim)]">
                  Valid on orders of {formatPrice(popupCoupon.min_order_amount)} or more
                  {popupCoupon.expires_at ? ` · Ends ${new Date(popupCoupon.expires_at).toLocaleDateString()}` : ''}.
                </p>
              )}

              <div className="w-full flex flex-col gap-2 pt-1">
                <Link
                  to={`/order?coupon=${encodeURIComponent(popupCoupon.code)}`}
                  onClick={dismiss}
                  className="p-btn p-btn-primary w-full py-3"
                >
                  <span>Claim &amp; Start Project</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={dismiss}
                  className="text-[13px] text-[var(--muted)] hover:text-[var(--text)] py-1 cursor-pointer transition-colors"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

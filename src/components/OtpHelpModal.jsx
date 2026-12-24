import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MailWarning, CheckCircle2, X, ShieldCheck } from 'lucide-react';

export function OtpHelpModal({ open, email, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="OTP Delivery Help"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 w-full max-w-md rounded-[26px] bg-[var(--card)] border border-[#ff5a00]/40 p-5 sm:p-6 shadow-[0_28px_72px_-20px_rgba(0,0,0,0.8)] flex flex-col gap-4"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close help"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-[#ff5a00]/15 border border-[#ff5a00]/35 text-[#ff8a3d] flex items-center justify-center shrink-0">
                <MailWarning className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-[22px] leading-tight text-[var(--text)]">
                  OTP Not Showing Up?
                </h2>
                <p className="text-[13px] text-[var(--muted)] mt-0.5">
                  A fresh code has been requested. Quick checklist if it hasn’t reached your inbox:
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3 text-[13.5px] text-[var(--text)]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">1. Double-check your email address</p>
                  <p className="text-[12.5px] text-[var(--muted)] break-all">
                    Make sure <span className="font-mono text-[var(--text)]">{email || 'your email'}</span> is spelled correctly.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">2. Check your Spam / Junk folder</p>
                  <p className="text-[12.5px] text-[var(--muted)]">
                    Sometimes automated codes land in <strong>Spam</strong>, <strong>Junk</strong>, or <strong>Promotions</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">3. Tap “Report as Not Spam”</p>
                  <p className="text-[12.5px] text-[var(--muted)]">
                    Mark the email as <strong>Not Spam</strong> so future OTPs and updates land straight in your primary Inbox.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-btn p-btn-primary w-full py-2.5"
            >
              <span>Got it, I’ll check</span>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Mail,
} from 'lucide-react';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { SignaturePad } from './SignaturePad';
import { OtpHelpModal } from './OtpHelpModal';
import { isValidName, isValidOtp } from '../lib/validation';
import {
  computeQuotationTotals,
  formatDisplayMoney,
  generateQuotationPdfAsync,
  getOrderCurrency,
} from '../lib/quotationPdf';

const SIGN_OTP_LENGTH = 6;

function getRemainingLabel(expiresAt) {
  if (!expiresAt) return '';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left to approve`;
  return `${Math.max(1, hours)}h left to approve`;
}

/**
 * Interactive Digital Signature & Quotation Confirmation Panel for Clients.
 * Requires bcrypt-verified 6-digit Email OTP before approving & locking the quote.
 */
export function ClientQuotationSign({ order, email, onApproved }) {
  const { settings } = useSiteConfig();
  const notify = useToast();

  const quotation = order?.quotation_data;
  const totals = useMemo(() => computeQuotationTotals(quotation), [quotation]);

  const [signerName, setSignerName] = useState(order?.client_name || '');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [accepted, setAccepted] = useState(false);

  // Quotation Signature OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState(Array(SIGN_OTP_LENGTH).fill(''));
  const [sendingOtp, setSendingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [otpHelpOpen, setOtpHelpOpen] = useState(false);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!quotation || !Array.isArray(quotation.items) || quotation.items.length === 0) {
    return null;
  }

  const targetEmail = (email || order?.client_email || '').trim().toLowerCase();
  const isSigned = Boolean(quotation.client_signature || order?.client_signed_at || order?.status === 'Approved');
  const isCancelled = order?.status === 'Cancelled';
  const expiresAt = order?.quotation_expires_at;
  const isExpired = expiresAt ? new Date(expiresAt).getTime() < Date.now() && !isSigned : false;
  const countdown = getRemainingLabel(expiresAt);
  const currency = quotation.currency || getOrderCurrency(order);

  const handleDownloadPdf = async (qOverride = null) => {
    const tid = notify.loading('Generating quotation PDF...');
    try {
      const { doc, filename } = await generateQuotationPdfAsync({
        order: { ...order, client_email: targetEmail },
        quotation: qOverride || quotation,
        settings,
      });
      doc.save(filename);
      notify.update(tid, 'success', `Downloaded ${filename}`);
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Unable to generate PDF.');
    }
  };

  const handleSendSignatureOtp = async () => {
    if (!isValidName(signerName, 2, 100)) {
      notify.error('Please enter your full name first.');
      return;
    }
    if (!signatureUrl) {
      notify.error('Please draw or type your digital signature first.');
      return;
    }
    if (!accepted) {
      notify.error('Please accept the quotation scope and payment terms first.');
      return;
    }
    if (cooldown > 0) return;

    setSendingOtp(true);
    const tid = notify.loading(`Sending 6-digit OTP to ${targetEmail}...`);
    try {
      const res = await invokeSendEmail('quotation_otp', {
        order_code: order.order_code,
        email: targetEmail,
      });
      if (!res?.ok || res?.skipped) {
        throw new Error(res?.error || res?.message || 'Unable to send verification OTP. Check send-email Edge Function.');
      }
      setOtpSent(true);
      setOtpDigits(Array(SIGN_OTP_LENGTH).fill(''));
      setCooldown(60);
      notify.update(tid, 'success', `6-digit verification OTP sent to ${targetEmail}!`);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Failed to send verification OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleOtpChange = (idx, value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[idx] = '';
      setOtpDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const next = Array(SIGN_OTP_LENGTH).fill('');
      const slice = cleaned.slice(0, SIGN_OTP_LENGTH);
      for (let i = 0; i < slice.length; i++) next[i] = slice[i];
      setOtpDigits(next);
      setTimeout(() => otpRefs.current[Math.min(SIGN_OTP_LENGTH - 1, slice.length - 1)]?.focus(), 0);
      return;
    }
    const next = [...otpDigits];
    next[idx] = cleaned;
    setOtpDigits(next);
    if (idx < SIGN_OTP_LENGTH - 1) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    const otpCode = otpDigits.join('').trim();
    if (!isValidName(signerName, 2, 100)) {
      notify.error('Please enter your full name.');
      return;
    }
    if (!signatureUrl) {
      notify.error('Please draw or type your digital signature.');
      return;
    }
    if (!accepted) {
      notify.error('Please confirm you accept the quotation scope and payment terms.');
      return;
    }
    if (!isValidOtp(otpCode, SIGN_OTP_LENGTH)) {
      notify.error('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (!supabase) {
      notify.error('Database connection is not ready.');
      return;
    }

    setSubmitting(true);
    const tid = notify.loading('Verifying OTP & confirming your quotation...');
    try {
      const signedAt = new Date().toISOString();
      const signedQuotation = {
        ...quotation,
        client_signature: signatureUrl,
        client_signer_name: signerName.trim(),
        client_signed_at: signedAt,
        otp_verified: true,
      };

      // Server-side bcrypt OTP verification + status update to 'Approved'
      const { data: updatedRows, error: rpcErr } = await supabase.rpc('approve_quotation', {
        p_order_code: order.order_code,
        p_email: targetEmail,
        p_client_signature: signatureUrl,
        p_signer_name: signerName.trim(),
        p_otp_code: otpCode,
      });
      if (rpcErr) throw rpcErr;

      const updatedOrder = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;

      // Regenerate dual-signed final PDF containing BOTH Authorized & Client signatures + Company Stamp
      const { base64, filename, blob } = await generateQuotationPdfAsync({
        order: {
          ...order,
          ...(updatedOrder || {}),
          client_email: targetEmail,
          status: 'Approved',
          client_signed_at: signedAt,
        },
        quotation: signedQuotation,
        settings,
      });

      let signedPdfUrl = '';
      try {
        const path = `quotations/signed-${order.order_code}-${Date.now()}.pdf`;
        const { error: upErr } = await supabase.storage
          .from('order-attachments')
          .upload(path, blob, { contentType: 'application/pdf', upsert: true });
        if (!upErr) {
          const { data: sData } = await supabase.storage
            .from('order-attachments')
            .createSignedUrl(path, 60 * 60 * 24 * 30);
          signedPdfUrl = sData?.signedUrl || '';
        }
      } catch {
        // Non-fatal: email still carries the full base64 dual-signed PDF
      }

      const emailRes = await invokeSendEmail('quotation_approved', {
        order_code: order.order_code,
        quote_number: signedQuotation.quote_number,
        client_name: signerName.trim(),
        client_email: targetEmail,
        grand_total: formatDisplayMoney(totals.total, currency),
        grand_total_amount: totals.total,
        quote_currency: currency,
        signed_at: signedAt,
        quotation_pdf_filename: `SIGNED-${filename}`,
        quotation_pdf_base64: base64,
        quotation_pdf_url: signedPdfUrl,
      });

      const msg =
        emailRes?.ok && !emailRes?.skipped
          ? 'OTP verified & quotation approved! Signed PDF emailed to you and our team.'
          : 'OTP verified! Quotation signed & order approved.';
      notify.update(tid, 'success', msg);

      if (onApproved) {
        onApproved({
          ...order,
          ...(updatedOrder || {}),
          status: 'Approved',
          quotation_data: signedQuotation,
          client_signed_at: signedAt,
        });
      }
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'OTP verification failed or quotation expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#ff5a00]/35 bg-[var(--bg-elev)] p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isSigned
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : isExpired || isCancelled
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  : 'bg-[#ff5a00]/15 text-[#ff8a3d] border border-[#ff5a00]/30'
            }`}
          >
            {isSigned ? (
              <ShieldCheck className="w-5 h-5" />
            ) : isExpired || isCancelled ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <FileSignature className="w-5 h-5" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="font-serif text-[20px] sm:text-[22px] leading-tight text-[var(--text)]">
              {isSigned
                ? 'Quotation Signed & Approved'
                : isExpired || isCancelled
                  ? 'Quotation Expired / Cancelled'
                  : 'Review & Sign Quotation'}
            </h3>
            <p className="font-mono text-[11.5px] sm:text-[12px] text-[var(--muted)] mt-0.5 break-all">
              {quotation.quote_number} ·{' '}
              <span className="text-[#ff8a3d] font-semibold">
                {formatDisplayMoney(totals.total, currency)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSigned && !isCancelled && countdown && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border whitespace-nowrap ${
                isExpired
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  : 'bg-[#ff5a00]/10 border-[#ff5a00]/30 text-[#ff8a3d]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{countdown}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => handleDownloadPdf()}
            className="p-btn py-2 px-4 text-[13px]"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isSigned ? 'Signed PDF' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      {/* Itemized Scope Summary */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] divide-y divide-[var(--line)] overflow-hidden">
        {quotation.items.map((item, idx) => (
          <div key={idx} className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-[13px] sm:text-[13.5px]">
            <div className="min-w-0">
              <p className="font-medium text-[var(--text)] break-words">{item.description}</p>
              {item.details && (
                <p className="text-[12px] text-[var(--muted)] break-words">{item.details}</p>
              )}
            </div>
            <span className="font-mono text-[12.5px] text-[var(--text)] shrink-0">
              {item.qty} × {formatDisplayMoney(item.rate, currency)}
            </span>
          </div>
        ))}
        <div className="px-3.5 sm:px-4 py-3 bg-[var(--bg-elev)] flex items-center justify-between gap-2 text-[14px]">
          <span className="font-semibold text-[var(--text)]">Grand Total</span>
          <span className="font-serif text-[20px] sm:text-[22px] text-[#ff5a00]">
            {formatDisplayMoney(totals.total, currency)}
          </span>
        </div>
      </div>

      {/* State: Already Signed */}
      {isSigned ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[13px] sm:text-[13.5px] text-emerald-300 min-w-0">
              <p className="font-semibold break-words">
                Approved by {quotation.client_signer_name || order?.client_name}
                {quotation.otp_verified ? ' (Email OTP Verified)' : ''}
              </p>
              {(quotation.client_signed_at || order?.client_signed_at) && (
                <p className="font-mono text-[11.5px] opacity-85">
                  Signed on {new Date(quotation.client_signed_at || order.client_signed_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
          {quotation.client_signature && (
            <img
              src={quotation.client_signature}
              alt="Client signature"
              className="h-12 w-auto rounded-lg bg-[#fffaf2] px-2 py-1 border border-emerald-500/30 self-start sm:self-center"
            />
          )}
        </div>
      ) : isExpired || isCancelled ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] sm:text-[13.5px] text-rose-400">
          This quotation was not confirmed within the 7-day approval window and can no longer be signed. Contact our team to request an updated quote.
        </div>
      ) : (
        <form onSubmit={handleApprove} className="flex flex-col gap-4 pt-1 border-t border-[var(--line)]">
          <p className="text-[12.5px] text-[var(--muted)] leading-relaxed">
            Unconfirmed quotations auto-cancel after <strong>7 days</strong>. Sign below and verify with a <strong>6-digit email OTP</strong> sent to <span className="font-mono text-[var(--text)] break-all">{targetEmail}</span> to confirm &amp; approve.
          </p>

          <label className="flex flex-col gap-1">
            <span className="text-[12.5px] font-medium text-[var(--muted)]">
              Signer Full Name *
            </span>
            <input
              type="text"
              required
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Your full legal name"
              className="glass-input px-4 py-2.5 text-[14px]"
            />
          </label>

          <SignaturePad
            label="Your Digital Signature *"
            value={signatureUrl}
            defaultName={signerName}
            height={132}
            onChange={setSignatureUrl}
          />

          <label className="inline-flex items-start gap-2.5 cursor-pointer text-[13px] text-[var(--text)]">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#ff5a00] shrink-0"
            />
            <span>
              I accept the deliverables, total price ({formatDisplayMoney(totals.total, currency)}), and payment terms listed in <strong>{quotation.quote_number}</strong>.
            </span>
          </label>

          {!otpSent ? (
            <button
              type="button"
              onClick={handleSendSignatureOtp}
              disabled={sendingOtp}
              className="p-btn p-btn-primary w-full sm:w-fit px-6 py-3 disabled:opacity-60"
            >
              {sendingOtp ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Mail className="w-4 h-4 shrink-0" />}
              <span>{sendingOtp ? 'Sending OTP...' : 'Send Verification OTP to Email'}</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-[#ff5a00]/35 bg-[var(--card)] p-4 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--text)]">
                  Enter 6-Digit Email OTP
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await handleSendSignatureOtp();
                    setOtpHelpOpen(true);
                  }}
                  disabled={sendingOtp || cooldown > 0}
                  className="text-[12.5px] font-medium text-[#ff8a3d] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>

              <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full max-w-sm">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    aria-label={`Signature OTP digit ${idx + 1}`}
                    className="glass-input w-full min-w-0 px-0 h-11 sm:h-12 text-center font-mono text-[17px] font-bold"
                  />
                ))}
              </div>

              <p className="rounded-xl bg-[var(--bg-elev)] border border-[var(--line)] px-3 py-2 text-[11.5px] text-[var(--muted)] leading-snug">
                Can’t find it? Check your <strong className="text-[var(--text)]">Spam / Junk</strong> folder and tap <strong className="text-[#ff8a3d]">Report as Not Spam</strong>.
              </p>

              <button
                type="submit"
                disabled={submitting || otpDigits.join('').length !== SIGN_OTP_LENGTH}
                className="p-btn p-btn-primary w-full sm:w-fit px-7 py-3 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <FileSignature className="w-4 h-4 shrink-0" />}
                <span>{submitting ? 'Verifying & Signing...' : 'Verify OTP & Approve'}</span>
              </button>
            </div>
          )}
        </form>
      )}

      <OtpHelpModal
        open={otpHelpOpen}
        email={targetEmail}
        onClose={() => setOtpHelpOpen(false)}
      />
    </div>
  );
}

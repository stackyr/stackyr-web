import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSignature,
  Loader2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { SignaturePad } from './SignaturePad';
import {
  computeQuotationTotals,
  formatMoney,
  generateQuotationPdfAsync,
} from '../lib/quotationPdf';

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
 * Mounted inside TrackOrderPage and MyOrdersPage whenever an order carries quotation_data.
 */
export function ClientQuotationSign({ order, email, onApproved }) {
  const { settings } = useSiteConfig();
  const notify = useToast();

  const quotation = order?.quotation_data;
  const totals = useMemo(() => computeQuotationTotals(quotation), [quotation]);

  const [signerName, setSignerName] = useState(order?.client_name || '');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!quotation || !Array.isArray(quotation.items) || quotation.items.length === 0) {
    return null;
  }

  const isSigned = Boolean(quotation.client_signature || order?.client_signed_at || order?.status === 'Approved');
  const isCancelled = order?.status === 'Cancelled';
  const expiresAt = order?.quotation_expires_at;
  const isExpired = expiresAt ? new Date(expiresAt).getTime() < Date.now() && !isSigned : false;
  const countdown = getRemainingLabel(expiresAt);
  const currency = quotation.currency || 'USD';

  const handleDownloadPdf = async (qOverride = null) => {
    const tid = notify.loading('Generating quotation PDF...');
    try {
      const { doc, filename } = await generateQuotationPdfAsync({
        order: { ...order, client_email: email || order?.client_email || '' },
        quotation: qOverride || quotation,
        settings,
      });
      doc.save(filename);
      notify.update(tid, 'success', `Downloaded ${filename}`);
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Unable to generate PDF.');
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!signerName.trim()) {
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
    if (!supabase) {
      notify.error('Database connection is not ready.');
      return;
    }

    setSubmitting(true);
    const tid = notify.loading('Recording signature & confirming your quotation...');
    try {
      const signedAt = new Date().toISOString();
      const signedQuotation = {
        ...quotation,
        client_signature: signatureUrl,
        client_signer_name: signerName.trim(),
        client_signed_at: signedAt,
      };

      // Verify & persist securely via SECURITY DEFINER RPC
      const { data: updatedRows, error: rpcErr } = await supabase.rpc('approve_quotation', {
        p_order_code: order.order_code,
        p_email: (email || order.client_email || '').trim(),
        p_client_signature: signatureUrl,
        p_signer_name: signerName.trim(),
      });
      if (rpcErr) throw rpcErr;

      const updatedOrder = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;

      // Regenerate dual-signed final PDF containing BOTH Authorized & Client signatures + Company Stamp
      const { base64, filename, blob } = await generateQuotationPdfAsync({
        order: {
          ...order,
          ...(updatedOrder || {}),
          client_email: email || order.client_email || '',
          status: 'Approved',
          client_signed_at: signedAt,
        },
        quotation: signedQuotation,
        settings,
      });

      // Optionally archive signed PDF in storage if user is authenticated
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

      // Send dual-signed confirmation PDF to BOTH Client AND Admin!
      const emailRes = await invokeSendEmail('quotation_approved', {
        order_code: order.order_code,
        quote_number: signedQuotation.quote_number,
        client_name: signerName.trim(),
        client_email: (email || order.client_email || '').trim(),
        grand_total: formatMoney(totals.total, currency),
        signed_at: signedAt,
        quotation_pdf_filename: `SIGNED-${filename}`,
        quotation_pdf_base64: base64,
        quotation_pdf_url: signedPdfUrl,
      });

      const msg = emailRes?.ok && !emailRes?.skipped
        ? 'Quotation approved! Signed PDF emailed to you and our team.'
        : 'Quotation signed & order approved!';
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
      notify.update(tid, 'error', err?.message || 'Unable to confirm quotation. It may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#ff5a00]/35 bg-[var(--bg-elev)] p-5 sm:p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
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
          <div>
            <h3 className="font-serif text-[22px] leading-tight text-[var(--text)]">
              {isSigned
                ? 'Quotation Signed & Approved'
                : isExpired || isCancelled
                  ? 'Quotation Expired / Cancelled'
                  : 'Review & Sign Quotation'}
            </h3>
            <p className="font-mono text-[12px] text-[var(--muted)] mt-0.5">
              {quotation.quote_number} · Grand Total:{' '}
              <span className="text-[#ff8a3d] font-semibold">
                {formatMoney(totals.total, currency)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSigned && !isCancelled && countdown && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold border ${
                isExpired
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  : 'bg-[#ff5a00]/10 border-[#ff5a00]/30 text-[#ff8a3d]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{countdown}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => handleDownloadPdf()}
            className="p-btn py-2 px-4 text-[13px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isSigned ? 'Signed PDF' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      {/* Itemized Scope Summary */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] divide-y divide-[var(--line)] overflow-hidden">
        {quotation.items.map((item, idx) => (
          <div key={idx} className="px-4 py-3 flex items-center justify-between gap-3 text-[13.5px]">
            <div className="min-w-0">
              <p className="font-medium text-[var(--text)] truncate">{item.description}</p>
              {item.details && (
                <p className="text-[12px] text-[var(--muted)] truncate">{item.details}</p>
              )}
            </div>
            <span className="font-mono text-[13px] text-[var(--text)] shrink-0">
              {item.qty} × {formatMoney(item.rate, currency)}
            </span>
          </div>
        ))}
        <div className="px-4 py-3 bg-[var(--bg-elev)] flex items-center justify-between text-[14px]">
          <span className="font-semibold text-[var(--text)]">Grand Total</span>
          <span className="font-serif text-[22px] text-[#ff5a00]">
            {formatMoney(totals.total, currency)}
          </span>
        </div>
      </div>

      {/* State: Already Signed */}
      {isSigned ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[13.5px] text-emerald-300">
              <p className="font-semibold">
                Approved by {quotation.client_signer_name || order?.client_name}
              </p>
              {(quotation.client_signed_at || order?.client_signed_at) && (
                <p className="font-mono text-[12px] opacity-85">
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
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400">
          This quotation was not confirmed within the 7-day approval window and can no longer be signed. Contact our team to request an updated quote.
        </div>
      ) : (
        /* Interactive Client Signature Confirmation Form */
        <form onSubmit={handleApprove} className="flex flex-col gap-4 pt-1 border-t border-[var(--line)]">
          <p className="text-[12.5px] text-[var(--muted)]">
            Note: Unconfirmed quotations are automatically cancelled after <strong>7 days</strong>. Sign below to lock in your quote and move your order straight to <strong>Approved</strong>.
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
            height={136}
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
              I accept the deliverables, total price ({formatMoney(totals.total, currency)}), and payment terms listed in quotation <strong>{quotation.quote_number}</strong>.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="p-btn p-btn-primary w-full sm:w-fit px-7 py-3 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSignature className="w-4 h-4" />}
            <span>{submitting ? 'Confirming...' : 'Confirm, Sign & Approve Quotation'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

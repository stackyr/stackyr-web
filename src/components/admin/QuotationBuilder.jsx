import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Plus,
  Trash2,
  Download,
  Eye,
  Save,
  FileText,
  MessageCircle,
  Loader2,
} from 'lucide-react';
import {
  CURRENCIES,
  buildDefaultQuotation,
  computeQuotationTotals,
  convertCurrencyAmount,
  formatDisplayMoney,
  generateQuotationPdfAsync,
  getOrderExchangeRate,
} from '../../lib/quotationPdf';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { SignaturePad } from '../SignaturePad';

export function QuotationBuilder({
  order,
  initialQuotation,
  settings,
  onClose,
  onSaveQuotation,
  onShareWhatsAppPdf,
}) {
  const { rate: liveRate } = useCurrency();
  const notify = useToast();
  const exRate = getOrderExchangeRate(order, liveRate);
  const [draft, setDraft] = useState(() =>
    buildDefaultQuotation(order, initialQuotation, settings, liveRate)
  );
  const [sharing, setSharing] = useState(false);

  const handleCurrencyChange = (nextCurrency) => {
    const prevCurrency = draft.currency || 'INR';
    if (nextCurrency === prevCurrency) return;
    const rateToUse = Number(draft.exchange_rate) || exRate || 85;
    const canConvert =
      (prevCurrency === 'INR' && nextCurrency === 'USD') ||
      (prevCurrency === 'USD' && nextCurrency === 'INR');

    setDraft((prev) => ({
      ...prev,
      currency: nextCurrency,
      exchange_rate: rateToUse,
      ...(canConvert
        ? {
            items: prev.items.map((item) => ({
              ...item,
              rate: convertCurrencyAmount(item.rate, prevCurrency, nextCurrency, rateToUse),
            })),
            discount_value:
              prev.discount_type === 'flat'
                ? convertCurrencyAmount(prev.discount_value, prevCurrency, nextCurrency, rateToUse)
                : prev.discount_value,
          }
        : {}),
    }));
    if (canConvert) {
      notify.info(`Converted amounts ${prevCurrency} → ${nextCurrency} (1 USD = ₹${Number(rateToUse).toFixed(2)})`);
    }
  };

  const hasDefaultSig = Boolean(settings?.default_signature_url);
  const hasDefaultStamp = Boolean(settings?.default_stamp_url);
  const [overrideSig, setOverrideSig] = useState(() => {
    const existingSig = initialQuotation?.authorized_signature || '';
    // Only open the manual pad immediately if there is NO default signature AND no saved custom signature yet
    if (!hasDefaultSig && !existingSig) return true;
    // Open pad only if saved quote used a custom drawn signature different from default
    return Boolean(existingSig && settings?.default_signature_url && existingSig !== settings.default_signature_url);
  });

  const totals = useMemo(() => computeQuotationTotals(draft), [draft]);

  const updateItem = (idx, field, val) => {
    setDraft((prev) => {
      const next = [...prev.items];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, items: next };
    });
  };

  const addItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, { description: '', details: '', qty: 1, rate: 0 }],
    }));
  };

  const removeItem = (idx) => {
    if (draft.items.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handlePreview = async () => {
    const tid = notify.loading('Rendering PDF preview...');
    try {
      const { blob } = await generateQuotationPdfAsync({ order, quotation: draft, settings });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noreferrer');
      notify.update(tid, 'success', 'Opened PDF preview in a new tab.');
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Unable to generate PDF preview.');
    }
  };

  const handleDownload = async () => {
    const tid = notify.loading('Generating quotation PDF...');
    try {
      const { doc, filename } = await generateQuotationPdfAsync({ order, quotation: draft, settings });
      doc.save(filename);
      notify.update(tid, 'success', `Downloaded ${filename}`);
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Unable to download PDF.');
    }
  };

  const handleWhatsApp = async () => {
    setSharing(true);
    try {
      await onShareWhatsAppPdf(draft, totals);
    } finally {
      setSharing(false);
    }
  };

  const sanitizeDecimal = (raw) => {
    const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  };

  const sanitizeInt = (raw) => String(raw ?? '').replace(/[^\d]/g, '');

  const handleSave = () => {
    const cleaned = {
      ...draft,
      discount_value: Number(draft.discount_value) || 0,
      tax_rate: Number(draft.tax_rate) || 0,
      items: draft.items
        .filter((i) => i.description.trim() !== '')
        .map((i) => ({
          ...i,
          qty: Math.max(1, Number(i.qty) || 1),
          rate: Number(i.rate) || 0,
        })),
    };
    if (!cleaned.items.length) {
      notify.error('Please add at least one deliverable line item.');
      return;
    }
    onSaveQuotation(cleaned, computeQuotationTotals(cleaned));
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 w-full max-w-4xl max-h-[92vh] rounded-[26px] bg-[var(--card)] border border-[var(--line)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[var(--line)] flex items-center justify-between gap-4 bg-[var(--bg-elev)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#ff5a00]/15 border border-[#ff5a00]/30 text-[#ff8a3d] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif text-[22px] leading-tight text-[var(--text)] truncate">
                Quotation Builder
              </h2>
              <p className="font-mono text-[11.5px] text-[var(--muted)] truncate">
                {order?.order_code} · {order?.client_name} ({order?.client_email})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quotation builder"
            className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center cursor-pointer hover:border-[var(--line-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {/* Meta row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Quote Number</span>
              <input
                type="text"
                value={draft.quote_number}
                onChange={(e) => setDraft({ ...draft, quote_number: e.target.value })}
                className="glass-input px-3.5 py-2 font-mono text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Currency</span>
              <select
                value={draft.currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="glass-input px-3.5 py-2 text-[13.5px]"
              >
                {Object.entries(CURRENCIES).map(([code, c]) => (
                  <option key={code} value={code}>{c.label}</option>
                ))}
              </select>
              <span className="font-mono text-[10.5px] text-[var(--dim)]">
                1 USD = ₹{Number(draft.exchange_rate || exRate).toFixed(2)}
                {order?.answers?.preferred_currency ? ` · Client picked ${order.answers.preferred_currency}` : ''}
              </span>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Issue Date</span>
              <input
                type="date"
                value={draft.issue_date}
                onChange={(e) => setDraft({ ...draft, issue_date: e.target.value })}
                className="glass-input px-3.5 py-2 font-mono text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Valid Until</span>
              <input
                type="date"
                value={draft.valid_until}
                onChange={(e) => setDraft({ ...draft, valid_until: e.target.value })}
                className="glass-input px-3.5 py-2 font-mono text-[13px]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-[var(--muted)]">Project Title</span>
            <input
              type="text"
              value={draft.project_title}
              onChange={(e) => setDraft({ ...draft, project_title: e.target.value })}
              placeholder="e.g. Custom E-Commerce Platform"
              className="glass-input px-3.5 py-2 text-[14px]"
            />
          </label>

          {/* Line Items */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--text)]">
                Deliverables &amp; Line Items
              </span>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/30 text-[#ff8a3d] text-[12px] font-semibold cursor-pointer hover:bg-[#ff5a00]/25"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {draft.items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[var(--card)] border border-[var(--line)] p-3 grid grid-cols-12 gap-2.5 items-start"
                >
                  <div className="col-span-12 sm:col-span-6 flex flex-col gap-1.5">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(idx, 'description', e.target.value)}
                      placeholder="Deliverable title"
                      className="glass-input px-3 py-2 text-[13.5px]"
                    />
                    <input
                      type="text"
                      value={item.details || ''}
                      onChange={(e) => updateItem(idx, 'details', e.target.value)}
                      placeholder="Optional scope notes"
                      className="glass-input px-3 py-1.5 text-[12px]"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-2 flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Qty</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={item.qty ?? ''}
                      onChange={(e) => updateItem(idx, 'qty', sanitizeInt(e.target.value))}
                      onBlur={() => {
                        if (!item.qty || Number(item.qty) < 1) updateItem(idx, 'qty', 1);
                      }}
                      placeholder="1"
                      className="glass-input px-2.5 py-2 font-mono text-[13px] text-center"
                    />
                  </div>

                  <div className="col-span-6 sm:col-span-3 flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Rate ({draft.currency})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={item.rate ?? ''}
                      onFocus={(e) => {
                        if (String(item.rate) === '0') e.target.select();
                      }}
                      onChange={(e) => updateItem(idx, 'rate', sanitizeDecimal(e.target.value))}
                      placeholder="0"
                      className="glass-input px-3 py-2 font-mono text-[13px] text-right tabular-nums"
                    />
                    <span className="font-mono text-[11px] text-[#ff8a3d] text-right">
                      = {formatDisplayMoney((Number(item.qty) || 0) * (Number(item.rate) || 0), draft.currency)}
                    </span>
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex justify-end pt-5">
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={draft.items.length <= 1}
                      aria-label="Remove line item"
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discount / Tax / Totals */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--muted)]">Discount Type</span>
                <select
                  value={draft.discount_type}
                  onChange={(e) => setDraft({ ...draft, discount_type: e.target.value })}
                  className="glass-input px-3.5 py-2 text-[13.5px]"
                >
                  <option value="flat">Flat Amount ({draft.currency})</option>
                  <option value="percent">Percentage (%)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--muted)]">Discount Value</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft.discount_value ?? ''}
                  onFocus={(e) => {
                    if (String(draft.discount_value) === '0') e.target.select();
                  }}
                  onChange={(e) => setDraft({ ...draft, discount_value: sanitizeDecimal(e.target.value) })}
                  placeholder="0"
                  className="glass-input px-3.5 py-2 font-mono text-[13.5px] tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-[12px] font-medium text-[var(--muted)]">Tax / GST (%)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft.tax_rate ?? ''}
                  onFocus={(e) => {
                    if (String(draft.tax_rate) === '0') e.target.select();
                  }}
                  onChange={(e) => {
                    const val = sanitizeDecimal(e.target.value);
                    setDraft({ ...draft, tax_rate: Number(val) > 100 ? '100' : val });
                  }}
                  placeholder="e.g. 18"
                  className="glass-input px-3.5 py-2 font-mono text-[13.5px] tabular-nums"
                />
              </label>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-2 text-[13.5px]">
              <div className="flex justify-between text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-mono">{formatDisplayMoney(totals.subtotal, draft.currency)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount</span>
                  <span className="font-mono">- {formatDisplayMoney(totals.discountAmount, draft.currency)}</span>
                </div>
              )}
              {totals.taxAmount > 0 && (
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Tax ({draft.tax_rate}%)</span>
                  <span className="font-mono">{formatDisplayMoney(totals.taxAmount, draft.currency)}</span>
                </div>
              )}
              <div className="border-t border-[var(--line)] pt-2.5 mt-1 flex justify-between items-baseline">
                <span className="font-semibold text-[var(--text)]">Grand Total</span>
                <span className="font-serif text-[26px] text-[#ff5a00]">
                  {formatDisplayMoney(totals.total, draft.currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Terms & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Payment Terms</span>
              <textarea
                rows={3}
                value={draft.payment_terms}
                onChange={(e) => setDraft({ ...draft, payment_terms: e.target.value })}
                className="glass-input px-3.5 py-2 text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">Additional Notes</span>
              <textarea
                rows={3}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className="glass-input px-3.5 py-2 text-[13px]"
              />
            </label>
          </div>

          {/* Authorized Signatory & Auto-Applied Default Stamp Panel */}
          <div className="rounded-2xl border border-[#ff5a00]/30 bg-[var(--bg-elev)] p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[13.5px] font-semibold text-[var(--text)]">
                  Authorized Signature &amp; Company Stamp
                </p>
                <p className="text-[12px] text-[var(--muted)]">
                  {(hasDefaultSig || hasDefaultStamp) && !overrideSig
                    ? 'Default signature & stamp from Branding & SEO are already applied to this quotation.'
                    : 'Shown beside the client acceptance signature on the generated PDF.'}
                </p>
              </div>
              {hasDefaultSig && (
                <button
                  type="button"
                  onClick={() => {
                    if (overrideSig) {
                      // Revert straight back to permanent default signature
                      setDraft((prev) => ({
                        ...prev,
                        authorized_signature: settings.default_signature_url,
                        authorized_name: prev.authorized_name || settings.default_signatory_name || '',
                        authorized_role: prev.authorized_role || settings.default_signatory_role || 'Authorized Signatory',
                        company_stamp: settings.default_stamp_url || prev.company_stamp || '',
                        authorized_signed_at: prev.authorized_signed_at || new Date().toISOString(),
                      }));
                      setOverrideSig(false);
                      notify.success('Restored default signature from Settings.');
                    } else {
                      setOverrideSig(true);
                    }
                  }}
                  className="p-btn py-1.5 px-3.5 text-[12px]"
                >
                  <span>{overrideSig ? 'Use Default Signature' : 'Override for This Quote'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--muted)]">Authorized Signatory Name</span>
                <input
                  type="text"
                  value={draft.authorized_name || ''}
                  onChange={(e) => setDraft({ ...draft, authorized_name: e.target.value })}
                  placeholder={settings?.default_signatory_name || settings?.site_name || 'Your Full Name'}
                  className="glass-input px-3.5 py-2 text-[13.5px]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-medium text-[var(--muted)]">Designation / Role</span>
                <input
                  type="text"
                  value={draft.authorized_role || 'Authorized Signatory'}
                  onChange={(e) => setDraft({ ...draft, authorized_role: e.target.value })}
                  placeholder="Founder & Architect"
                  className="glass-input px-3.5 py-2 text-[13.5px]"
                />
              </label>
            </div>

            {/* Live Side-by-Side Preview of Applied Default Signature & Stamp */}
            {!overrideSig && (draft.authorized_signature || hasDefaultSig || draft.company_stamp || hasDefaultStamp) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#fffaf2] border border-[#e2d2be] p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#7d7064]">
                      Applied Signature
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10.5px] font-semibold">
                      Default Applied
                    </span>
                  </div>
                  <div className="h-20 flex items-center justify-center overflow-hidden">
                    {(draft.authorized_signature || settings?.default_signature_url) ? (
                      <img
                        src={draft.authorized_signature || settings?.default_signature_url}
                        alt="Applied authorized signature"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[12px] text-[#a8998a]">No default signature uploaded</span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-[#fffaf2] border border-[#e2d2be] p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#7d7064]">
                      Applied Company Stamp
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10.5px] font-semibold">
                      {(draft.company_stamp || settings?.default_stamp_url) ? 'Default Applied' : 'Optional'}
                    </span>
                  </div>
                  <div className="h-20 flex items-center justify-center overflow-hidden">
                    {(draft.company_stamp || settings?.default_stamp_url) ? (
                      <img
                        src={draft.company_stamp || settings?.default_stamp_url}
                        alt="Applied company stamp"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[12px] text-[#a8998a]">Upload stamp in Branding &amp; SEO</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <SignaturePad
                  label="Draw / Type Custom Signature (This Quote Only)"
                  value={draft.authorized_signature || ''}
                  defaultName={draft.authorized_name || settings?.default_signatory_name || settings?.site_name || ''}
                  height={128}
                  onChange={(dataUrl) =>
                    setDraft((prev) => ({
                      ...prev,
                      authorized_signature: dataUrl,
                      authorized_signed_at: dataUrl ? new Date().toISOString() : '',
                    }))
                  }
                />

                {(draft.company_stamp || settings?.default_stamp_url) && (
                  <div className="flex items-center gap-3 pt-2 border-t border-[var(--line)]">
                    <div className="w-16 h-16 rounded-xl bg-[#fffaf2] border border-[#e2d2be] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                      <img
                        src={draft.company_stamp || settings?.default_stamp_url}
                        alt="Company stamp"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-[var(--text)]">
                        Company Stamp Auto-Applied
                      </p>
                      <p className="text-[11.5px] text-[var(--muted)]">
                        Loaded from Admin → Branding &amp; SEO. Stamped beside your signature on the PDF.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions — Clean 2-col touch grid on mobile */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[var(--line)] bg-[var(--bg-elev)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button type="button" onClick={handlePreview} className="p-btn py-2 px-3 sm:px-4 text-[13px] w-full sm:w-auto">
              <Eye className="w-4 h-4 shrink-0" />
              <span>Preview</span>
            </button>
            <button type="button" onClick={handleDownload} className="p-btn py-2 px-3 sm:px-4 text-[13px] w-full sm:w-auto">
              <Download className="w-4 h-4 shrink-0" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              disabled={sharing}
              className="p-btn col-span-2 sm:col-span-1 py-2 px-3 sm:px-4 text-[13px] !text-emerald-400 w-full sm:w-auto"
            >
              {sharing ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <MessageCircle className="w-4 h-4 shrink-0" />}
              <span>Share PDF on WhatsApp</span>
            </button>
          </div>

          <button type="button" onClick={handleSave} className="p-btn p-btn-primary py-2.5 px-6 text-[14px] w-full sm:w-auto">
            <Save className="w-4 h-4 shrink-0" />
            <span>Apply to Order</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

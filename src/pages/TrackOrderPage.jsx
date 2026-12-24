import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, RefreshCw, Loader2, Search, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDisplayMoney, getOrderCurrency } from '../lib/quotationPdf';
import { isValidEmail, isValidOrderCode } from '../lib/validation';
import { WaterCard } from '../components/WaterCard';
import { ClientQuotationSign } from '../components/ClientQuotationSign';

const STEPS = [
  { key: 'Received', desc: 'Brief logged' },
  { key: 'Reviewing', desc: 'Scope & quote review' },
  { key: 'Approved', desc: 'Quotation signed' },
  { key: 'In Progress', desc: 'Design & build sprint' },
  { key: 'Testing', desc: 'QA & staging' },
  { key: 'Delivered', desc: 'Production launch' },
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderCode, setOrderCode] = useState(searchParams.get('code') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const lookupOrder = async (codeToFetch, emailToFetch) => {
    const c = (codeToFetch ?? orderCode).trim();
    const em = (emailToFetch ?? email).trim().toLowerCase();
    if (!c || !em || !supabase) return;
    if (!isValidOrderCode(c)) {
      setErrorMsg('Please enter a valid Order ID (e.g. STK-2026-104).');
      return;
    }
    if (!isValidEmail(em)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setNotFound(false);
    setErrorMsg('');
    try {
      const { data, error } = await supabase.rpc('track_order', {
        p_order_code: c,
        p_email: em,
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        setOrder(null);
        setNotFound(true);
      } else {
        setOrder(row);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qCode = searchParams.get('code');
    const qEmail = searchParams.get('email');
    if (qCode && qEmail) {
      setOrderCode(qCode);
      setEmail(qEmail);
      lookupOrder(qCode, qEmail);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookupOrder();
  };

  const activeIndex = order
    ? Math.max(0, STEPS.findIndex((s) => s.key === order.status))
    : -1;

  const historyList = Array.isArray(order?.status_history) ? order.status_history : [];

  const getStepDate = (stepKey) => {
    const entry = [...historyList].reverse().find((h) => h.status === stepKey);
    if (!entry?.timestamp) return '';
    return new Date(entry.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-14 flex flex-col gap-10">
      <WaterCard variant="lg" interactive={false} className="max-w-2xl w-full mx-auto p-6 sm:p-9 gap-5">
        <div className="text-center">
          <h1 className="peelo-h2 mb-2">
            Track Your <span className="text-[#ff5a00]">Project</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Enter your Order ID and email to inspect live build milestones and architect updates.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <label className="sm:col-span-4 flex flex-col gap-1.5">
            <span className="font-label text-label-md">Order ID</span>
            <input
              type="text"
              required
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="STK-2026-104"
              className="glass-input w-full px-4 py-3 font-mono text-mono-md"
            />
          </label>
          <label className="sm:col-span-5 flex flex-col gap-1.5">
            <span className="font-label text-label-md">Client Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="glass-input w-full px-4 py-3 text-body-md"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="cut-btn btn-liquid sm:col-span-3 inline-flex items-center justify-center gap-2 px-5 py-3 font-label text-label-lg disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Check</span>
          </button>
        </form>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 px-4 py-3 text-body-sm">
            {errorMsg}
          </div>
        )}

        {notFound && (
          <div className="rounded-2xl bg-orange-500/10 border border-orange-500/30 text-orange-700 dark:text-orange-300 px-4 py-3 text-body-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>No order matched that Order ID and email combination.</span>
          </div>
        )}
      </WaterCard>

      {order && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-6"
        >
          <WaterCard variant="lg" interactive={false} className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-300/50 dark:border-white/10 mb-6">
              <div className="flex items-center gap-3">
                <span className="cut-badge px-3.5 py-1 bg-orange-500/10 border border-orange-500/25 font-mono text-mono-md text-orange-600 dark:text-orange-300 tabular-nums">
                  {order.order_code}
                </span>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                  {order.client_name}’s Build
                </h2>
              </div>
              <span className="cut-badge px-3.5 py-1 bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-label text-label-md">
                {order.status}
              </span>
            </div>

            {order.status === 'Cancelled' ? (
              <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-200 font-body text-body-md">
                This order has been marked as Cancelled. Contact our studio if you wish to reopen it.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
                {STEPS.map((st, idx) => {
                  const isDone = idx < activeIndex || order.status === 'Delivered';
                  const isCurrent = idx === activeIndex && order.status !== 'Delivered';
                  const dateLabel = getStepDate(st.key);

                  return (
                    <div
                      key={st.key}
                      className={`rounded-[20px] p-4 flex flex-col gap-1.5 border transition-all ${
                        isCurrent
                          ? 'bg-orange-500 text-zinc-950 border-orange-400 shadow-[0_12px_30px_-8px_rgba(249,115,22,0.5)]'
                          : isDone
                          ? 'bg-orange-500/10 border-orange-500/30'
                          : 'bg-zinc-900/5 dark:bg-white/5 border-zinc-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        {isCurrent ? (
                          <span className="relative inline-flex items-center justify-center w-6 h-6">
                            <span className="anim-beacon absolute inset-0 rounded-full bg-zinc-950/30" />
                            <RefreshCw className="w-4 h-4 relative animate-spin" style={{ animationDuration: '4s' }} />
                          </span>
                        ) : isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5 text-zinc-400" />
                        )}

                        <span className={`font-mono text-label-sm tabular-nums ${isCurrent ? 'text-zinc-900/90 font-semibold' : 'text-zinc-500 dark:text-zinc-400'}`}>
                          {isCurrent ? 'Active' : dateLabel || (isDone ? 'Done' : 'Pending')}
                        </span>
                      </div>
                      <p className={`font-title text-title-md ${isCurrent ? 'text-zinc-950 font-bold' : 'text-light-on-surface dark:text-white'}`}>
                        {st.key}
                      </p>
                      <p className={`font-body text-body-sm ${isCurrent ? 'text-zinc-900/85' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                        {st.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </WaterCard>

          {/* Interactive Client Quotation Review & Digital Signature Panel */}
          {order.quotation_data && (
            <ClientQuotationSign
              order={order}
              email={email}
              onApproved={(updated) => setOrder((prev) => ({ ...prev, ...updated }))}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <WaterCard as="article" className="p-6 gap-4">
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                Project Summary
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Service</span>
                  <p className="font-title text-title-md capitalize">{(order.service_slug || 'Custom').replace(/-/g, ' ')}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {order.quote_amount !== null && order.quote_amount !== undefined ? 'Confirmed Quote' : 'Target Budget'}
                  </span>
                  <p className="font-mono text-title-md font-semibold text-liquid-gradient tabular-nums">
                    {order.quote_amount !== null && order.quote_amount !== undefined
                      ? formatDisplayMoney(order.quote_amount, getOrderCurrency(order))
                      : order.budget || 'Pending review'}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Design Vibe</span>
                  <p className="font-body text-body-md">{order.answers?.design_vibe || '—'}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Timeline</span>
                  <p className="font-body text-body-md">{order.timeline || '—'}</p>
                </div>
              </div>
              {Array.isArray(order.answers?.core_features) && order.answers.core_features.length > 0 && (
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Selected Features</span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {order.answers.core_features.map((f) => (
                      <span key={f} className="cut-badge px-3 py-1 bg-orange-500/10 border border-orange-500/20 font-label text-label-sm text-orange-600 dark:text-orange-300">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </WaterCard>

            <WaterCard as="article" className="p-6 gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                  Lead Architect Update
                </h3>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {new Date(order.updated_at).toLocaleDateString()}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {order.admin_message
                  ? `“${order.admin_message}”`
                  : 'Your brief is queued with our engineering leads. Status updates and your confirmed quote will appear here shortly.'}
              </p>
            </WaterCard>
          </div>
        </motion.section>
      )}
    </div>
  );
}

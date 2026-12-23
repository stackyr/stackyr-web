import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  X,
  UploadCloud,
  CheckCircle2,
  MessageCircle,
  Loader2,
  Trash2,
  Tag,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import {
  isValidName,
  isValidPhone,
  sanitizeSafeUrl,
  sanitizeText,
  validateUploadFile,
} from '../lib/validation';
import { BrandMark } from '../components/BrandMark';
import { DynamicIcon } from '../lib/icons';
import { WaterCard } from '../components/WaterCard';

const DRAFT_KEY = 'stackyr_order_draft_v1';

function generateOrderCode() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100 + Math.random() * 900);
  const rand2 = Math.floor(10 + Math.random() * 90);
  return `STK-${year}-${rand}${rand2}`;
}

export function OrderStudioPage() {
  const { settings, services, formSteps, publicCoupons, loading: configLoading } = useSiteConfig();
  const { user, profile } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSlug = searchParams.get('service');
  const preselectedCoupon = searchParams.get('coupon');

  const [answers, setAnswers] = useState(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [currentIdx, setCurrentIdx] = useState(0);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [couponInput, setCouponInput] = useState(() => (preselectedCoupon || '').toUpperCase());
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponErr, setCouponErr] = useState('');

  useEffect(() => {
    if (!preselectedSlug) return;
    setAnswers((prev) => {
      if (prev.project_type === preselectedSlug) return prev;
      return { ...prev, project_type: preselectedSlug };
    });
  }, [preselectedSlug]);

  useEffect(() => {
    if (!user) return;
    setAnswers((prev) => ({
      ...prev,
      contact_name: prev.contact_name || profile?.full_name || '',
      // Always lock order email to the authenticated user's verified email (prevents cross-account spoofing)
      contact_email: user.email || '',
      contact_phone: prev.contact_phone || profile?.whatsapp || profile?.phone || '',
    }));
  }, [user, profile]);

  useEffect(() => {
    if (submittedOrder) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(answers));
    } catch {
      // ignore storage errors
    }
  }, [answers, submittedOrder]);

  const visibleSteps = useMemo(() => {
    const active = formSteps.filter((s) => s.is_active !== false);
    return active.filter((step) => {
      if (!step.depends_on_key) return true;
      const depVal = answers[step.depends_on_key];
      if (!step.depends_on_value) return Boolean(depVal);
      if (Array.isArray(depVal)) return depVal.includes(step.depends_on_value);
      return String(depVal || '') === String(step.depends_on_value);
    });
  }, [formSteps, answers]);

  useEffect(() => {
    if (currentIdx >= visibleSteps.length && visibleSteps.length > 0) {
      setCurrentIdx(visibleSteps.length - 1);
    }
  }, [visibleSteps.length, currentIdx]);

  const currentStep = visibleSteps[currentIdx] || null;

  const estimateSummary = useMemo(() => {
    let base = 0;
    let serviceTitle = '';
    const projectTypeVal = answers.project_type;
    const projectStep = formSteps.find((s) => s.step_key === 'project_type');

    if (projectTypeVal) {
      const matchedOpt = (Array.isArray(projectStep?.options) ? projectStep.options : []).find(
        (o) => o.value === projectTypeVal || o.label === projectTypeVal
      );
      const matchedSrv = services.find((s) => s.slug === projectTypeVal);
      if (matchedSrv) {
        base += Number(matchedSrv.base_price) || 0;
        serviceTitle = matchedSrv.title;
      } else if (matchedOpt) {
        base += Number(matchedOpt.price) || 0;
        serviceTitle = matchedOpt.label || projectTypeVal;
      } else {
        serviceTitle = projectTypeVal;
      }
    }

    formSteps.forEach((step) => {
      if (step.step_key === 'project_type') return;
      const val = answers[step.step_key];
      const opts = Array.isArray(step.options) ? step.options : [];
      if (Array.isArray(val)) {
        val.forEach((v) => {
          const opt = opts.find((o) => o.value === v || o.label === v);
          if (opt) base += Number(opt.cost || opt.price || 0);
        });
      } else if (val) {
        const opt = opts.find((o) => o.value === val || o.label === val);
        if (opt) base += Number(opt.price || opt.cost || 0);
      }
    });

    const numericBase = Number(answers.budget_amount) || base || 0;
    const discountAmount = appliedCoupon
      ? appliedCoupon.discount_type === 'percent'
        ? Math.min(
            numericBase,
            appliedCoupon.max_discount !== null && appliedCoupon.max_discount !== undefined
              ? Math.min(
                  Math.round((numericBase * Number(appliedCoupon.discount_value)) / 100),
                  Number(appliedCoupon.max_discount)
                )
              : Math.round((numericBase * Number(appliedCoupon.discount_value)) / 100)
          )
        : Math.min(numericBase, Number(appliedCoupon.discount_value) || 0)
      : 0;
    const finalTotal = Math.max(0, numericBase - discountAmount);

    const targetBudget =
      numericBase > 0 ? `$${numericBase.toLocaleString()}` : 'Calibrating...';

    return {
      serviceTitle: serviceTitle || 'Not selected yet',
      estimatedBase: base,
      numericBase,
      discountAmount,
      finalTotal,
      displayBudget: targetBudget,
      displayFinal: numericBase > 0 ? `$${finalTotal.toLocaleString()}` : 'Calibrating...',
      features: Array.isArray(answers.core_features) ? answers.core_features : [],
      designVibe: answers.design_vibe || '—',
      timeline: answers.timeline || '2–4 Weeks',
    };
  }, [answers, formSteps, services, appliedCoupon]);

  const applyCoupon = async (overrideCode) => {
    const code = String(overrideCode !== undefined ? overrideCode : couponInput)
      .trim()
      .toUpperCase();
    if (!code) {
      setCouponErr('Please enter a coupon code.');
      return;
    }
    if (!supabase) {
      setCouponErr('Supabase is not configured yet.');
      return;
    }
    setCouponBusy(true);
    setCouponErr('');
    try {
      const orderAmt = estimateSummary.numericBase || 0;
      const { data, error } = await supabase.rpc('validate_coupon', {
        p_code: code,
        p_order_amount: orderAmt,
      });
      if (error) {
        throw error;
      }
      if (!data?.valid) {
        setAppliedCoupon(null);
        setCouponErr(data?.message || 'Invalid coupon code.');
        notify.error(data?.message || 'Invalid coupon code.');
        return;
      }
      setAppliedCoupon(data);
      setCouponInput(data.code);
      notify.success(`Coupon ${data.code} applied!`);
    } catch (err) {
      const msg =
        err?.code === 'PGRST202' || /could not find the function/i.test(err?.message || '')
          ? 'Run the coupons SQL migration first to enable coupon validation.'
          : err?.message || 'Unable to verify coupon right now.';
      setCouponErr(msg);
      notify.error(msg);
    } finally {
      setCouponBusy(false);
    }
  };

  useEffect(() => {
    if (!preselectedCoupon || appliedCoupon || configLoading) return;
    applyCoupon(preselectedCoupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedCoupon, configLoading]);

  const setAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setErrorMsg('');
  };

  const toggleChip = (stepKey, value) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[stepKey]) ? prev[stepKey] : [];
      const exists = current.includes(value);
      return {
        ...prev,
        [stepKey]: exists ? current.filter((v) => v !== value) : [...current, value],
      };
    });
  };

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0 || !supabase) return;
    setUploading(true);
    setErrorMsg('');
    const list = Array.from(files);
    const tid = notify.loading(`Uploading ${list.length} file${list.length > 1 ? 's' : ''}...`);
    try {
      const uploaded = [];
      for (const file of list) {
        const check = validateUploadFile(file, { maxMB: 10 });
        if (!check.ok) {
          throw new Error(check.error);
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user?.id || 'auth'}/${Date.now()}-${safeName}`;
        const { error } = await supabase.storage.from('order-attachments').upload(path, file);
        if (error) throw error;
        uploaded.push({ name: file.name, path, size: file.size });
      }
      setAttachments((prev) => [...prev, ...uploaded]);
      notify.update(tid, 'success', `Uploaded ${uploaded.length} file${uploaded.length > 1 ? 's' : ''} successfully.`);
    } catch (err) {
      const msg = err?.message || 'Failed to upload file. Ensure order-attachments bucket exists.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setUploading(false);
    }
  };

  const validateCurrentStep = () => {
    if (!currentStep) return true;
    if (currentStep.input_type === 'contact_group') {
      if (!isValidName(answers.contact_name)) {
        setErrorMsg('Please enter your full name (minimum 2 characters).');
        return false;
      }
      if (answers.contact_phone && !isValidPhone(answers.contact_phone)) {
        setErrorMsg('Please enter a valid phone / WhatsApp number (7–15 digits).');
        return false;
      }
      return true;
    }
    if (!currentStep.is_required) return true;
    const val = answers[currentStep.step_key];
    if (Array.isArray(val)) {
      if (val.length === 0) {
        setErrorMsg('Please select at least one option to continue.');
        return false;
      }
    } else if (currentStep.input_type === 'budget_timeline') {
      return true;
    } else if (!val || String(val).trim() === '') {
      setErrorMsg('Please select or enter an answer before continuing.');
      return false;
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    if (currentIdx < visibleSteps.length - 1) {
      setCurrentIdx((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!user) {
      notify.error('Please sign in first to submit your project order.');
      navigate('/login', { state: { from: `/order${window.location.search}` } });
      return;
    }

    if (!supabase) {
      setErrorMsg('Supabase is not configured yet.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    const tid = notify.loading('Submitting your project brief...');
    try {
      const orderCode = generateOrderCode();
      const budgetStr = answers.budget_amount
        ? `$${Number(answers.budget_amount).toLocaleString()}`
        : estimateSummary.estimatedBase > 0
        ? `$${estimateSummary.estimatedBase.toLocaleString()}`
        : '';
      const timelineStr = answers.timeline || '2–4 Weeks';

      // Always bind order ownership & email strictly to the verified authenticated JWT session
      const verifiedEmail = String(user.email || '').trim().toLowerCase();
      const safeAnswers = {
        ...answers,
        contact_name: sanitizeText(answers.contact_name || profile?.full_name || 'Client', 100),
        contact_email: verifiedEmail,
        contact_phone: sanitizeText(answers.contact_phone || '', 30),
        ...(answers.reference_url ? { reference_url: sanitizeSafeUrl(answers.reference_url) } : {}),
      };

      const payload = {
        order_code: orderCode,
        user_id: user.id,
        service_slug: sanitizeText(answers.project_type || '', 80),
        client_name: safeAnswers.contact_name,
        client_email: verifiedEmail,
        client_phone: safeAnswers.contact_phone,
        answers: {
          ...safeAnswers,
          ...(appliedCoupon
            ? {
                coupon_code: appliedCoupon.code,
                discount_amount: estimateSummary.discountAmount,
                final_estimate: estimateSummary.finalTotal,
              }
            : {}),
        },
        attachments,
        budget:
          appliedCoupon && estimateSummary.numericBase > 0
            ? `$${estimateSummary.finalTotal.toLocaleString()} (${appliedCoupon.code} applied)`
            : budgetStr,
        timeline: timelineStr,
        coupon_code: appliedCoupon?.code || '',
        discount_amount: appliedCoupon ? estimateSummary.discountAmount : 0,
        status: 'Received',
        status_history: [
          {
            status: 'Received',
            note: appliedCoupon
              ? `Project brief logged via AI Order Studio (Coupon ${appliedCoupon.code}: -$${estimateSummary.discountAmount.toLocaleString()})`
              : 'Project brief logged via AI Order Studio',
            timestamp: new Date().toISOString(),
          },
        ],
      };

      let { error } = await supabase.from('orders').insert(payload);
      if (
        error &&
        (error.message?.includes('coupon_code') || error.message?.includes('discount_amount'))
      ) {
        const { coupon_code: _cc, discount_amount: _da, ...legacyPayload } = payload;
        const retry = await supabase.from('orders').insert(legacyPayload);
        error = retry.error;
      }
      if (error) throw error;

      if (appliedCoupon?.code) {
        try {
          await supabase.rpc('redeem_coupon', { p_code: appliedCoupon.code });
        } catch {
          // Ignore if RPC not migrated yet
        }
      }

      await invokeSendEmail('order_created', {
        order_code: orderCode,
        service_slug: payload.service_slug,
        service_title: estimateSummary.serviceTitle,
        client_name: payload.client_name,
        client_email: payload.client_email,
        client_phone: payload.client_phone,
        budget: payload.budget,
        timeline: payload.timeline,
        answers: payload.answers,
      });

      window.localStorage.removeItem(DRAFT_KEY);
      setSubmittedOrder(payload);
      notify.update(tid, 'success', `Order ${orderCode} submitted!`);
    } catch (err) {
      const msg = err?.message || 'Failed to submit order. Please try again.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    setErrorMsg('');
    if (currentIdx > 0) setCurrentIdx((i) => i - 1);
  };

  const openWhatsAppReceipt = () => {
    if (!submittedOrder) return;
    const phone = (settings?.whatsapp || '').replace(/[^\d]/g, '');
    const text = `Hi ${settings?.site_name || 'STACKYR Web'}! I just submitted project brief ${submittedOrder.order_code}.\nService: ${estimateSummary.serviceTitle}\nBudget: ${submittedOrder.budget || 'TBD'}\nTimeline: ${submittedOrder.timeline}\nName: ${submittedOrder.client_name}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noreferrer');
  };

  const totalSteps = Math.max(visibleSteps.length, 1);
  const progressPct = submittedOrder
    ? 100
    : Math.round(((currentIdx + 1) / totalSteps) * 100);

  return (
    <div className="relative min-h-screen overflow-x-clip flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <div className="peelo-hero-glow" aria-hidden="true" />

      {/* Top Waterdrop Progress Header */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
        <div className="max-w-6xl mx-auto glass-panel overflow-hidden">
          <div className="w-full h-1.5 bg-orange-500/10 dark:bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-[#ff5a00] to-[#ff8a3d]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            <Link to="/" className="shrink-0 min-w-0">
              <BrandMark />
            </Link>

            <span className="cut-badge px-2.5 sm:px-3.5 py-1 bg-orange-500/10 dark:bg-orange-400/15 border border-orange-500/25 font-mono text-[11px] sm:text-label-md text-orange-600 dark:text-orange-300 tabular-nums whitespace-nowrap shrink-0">
              {submittedOrder ? 'Done' : `Step ${currentIdx + 1}/${totalSteps}`}
            </span>

            <Link
              to="/"
              className="cut-badge btn-glass inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-1.5 font-label text-label-sm sm:text-label-md text-zinc-700 dark:text-zinc-200 shrink-0"
              aria-label="Save & Exit"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Save &amp; Exit</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-32">
        {configLoading && visibleSteps.length === 0 ? (
          <div className="py-24 flex items-center justify-center gap-3 text-light-on-surface-variant">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            <span>Loading AI Order Studio...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Conversational Workspace */}
            <section className="lg:col-span-8 flex flex-col gap-6">
              {submittedOrder ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <WaterCard variant="lg" interactive={false} className="p-8 sm:p-12 text-center items-center gap-5">
                    <div className="cut-badge w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shadow-[0_12px_30px_-8px_rgba(16,185,129,0.35)]">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <span className="cut-badge px-4 py-1.5 bg-orange-500/10 border border-orange-500/25 font-mono text-mono-md text-orange-600 dark:text-orange-300 tabular-nums">
                      {submittedOrder.order_code}
                    </span>
                    <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
                      Project Brief Received!
                    </h1>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                      We locked in your requirement summary and sent a confirmation to{' '}
                      <strong className="text-light-on-surface dark:text-white">
                        {submittedOrder.client_email}
                      </strong>
                      . Track every build milestone live with your Order ID.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <Link
                        to={`/track?code=${encodeURIComponent(submittedOrder.order_code)}&email=${encodeURIComponent(submittedOrder.client_email)}`}
                        className="cut-btn btn-liquid inline-flex items-center gap-2 px-6 py-3 font-label text-label-lg"
                      >
                        <span>Track Order</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={openWhatsAppReceipt}
                        className="cut-btn btn-glass inline-flex items-center gap-2 px-6 py-3 text-emerald-700 dark:text-emerald-300 font-label text-label-lg cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Send via WhatsApp</span>
                      </button>
                    </div>
                  </WaterCard>
                </motion.div>
              ) : currentStep ? (
                <>
                  {/* AI Assistant Prompt Bubble */}
                  <div className="flex items-start gap-3.5">
                    <div className="cut-badge btn-liquid w-11 h-11 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <WaterCard variant="lg" interactive={false} className="px-6 py-5 max-w-xl">
                      <p className="font-headline text-headline-sm text-light-on-surface dark:text-white mb-1.5 text-balance">
                        {currentStep.prompt}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
                        <span className="inline-flex gap-1 shrink-0" aria-hidden="true">
                          <span className="anim-dot-1 w-1.5 h-1.5 rounded-full bg-orange-500" />
                          <span className="anim-dot-2 w-1.5 h-1.5 rounded-full bg-orange-500/70" />
                          <span className="anim-dot-3 w-1.5 h-1.5 rounded-full bg-orange-500/60" />
                        </span>
                        <span>{currentStep.helper_text}</span>
                      </p>
                    </WaterCard>
                  </div>

                  {errorMsg && (
                    <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 px-4 py-3 text-body-sm">
                      {errorMsg}
                    </div>
                  )}

                  {/* Dynamic Step Input */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStep.step_key}
                      initial={{ opacity: 0, y: 14, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {currentStep.input_type === 'cards' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {(Array.isArray(currentStep.options) ? currentStep.options : []).map((opt, idx) => {
                            const selected = answers[currentStep.step_key] === opt.value;
                            return (
                              <WaterCard
                                as="button"
                                key={idx}
                                type="button"
                                onClick={() => setAnswer(currentStep.step_key, opt.value)}
                                className={`text-left p-5 cursor-pointer ${
                                  opt.fullWidth ? 'sm:col-span-2' : ''
                                } ${
                                  selected
                                    ? 'ring-2 ring-orange-500/70 border-orange-400/70 bg-orange-500/10 dark:bg-orange-400/15'
                                    : ''
                                }`}
                              >
                                <div className="flex items-start gap-4">
                                  <div className="drop-orb w-11 h-11 flex items-center justify-center text-orange-600 dark:text-orange-300 shrink-0">
                                    <DynamicIcon name={opt.icon} className="w-5 h-5" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <h3 className="font-headline text-title-md text-light-on-surface dark:text-white">
                                        {opt.label}
                                      </h3>
                                      {opt.price > 0 && (
                                        <span className="cut-badge px-2.5 py-0.5 bg-orange-500/10 font-mono text-label-sm text-orange-600 dark:text-orange-300 tabular-nums">
                                          ${Number(opt.price).toLocaleString()}
                                        </span>
                                      )}
                                    </div>
                                    {opt.desc && (
                                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                                        {opt.desc}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </WaterCard>
                            );
                          })}
                        </div>
                      )}

                      {currentStep.input_type === 'multi_chips' && (
                        <WaterCard variant="lg" interactive={false} className="p-6">
                          <div className="flex flex-wrap gap-3">
                            {(Array.isArray(currentStep.options) ? currentStep.options : []).map((opt, idx) => {
                              const selectedList = Array.isArray(answers[currentStep.step_key])
                                ? answers[currentStep.step_key]
                                : [];
                              const isSelected = selectedList.includes(opt.value);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => toggleChip(currentStep.step_key, opt.value)}
                                  className={`cut-badge inline-flex items-center gap-2 px-4 py-2.5 font-label text-label-md border cursor-pointer transition-all ${
                                    isSelected
                                      ? 'btn-liquid'
                                      : 'btn-glass text-zinc-800 dark:text-zinc-100'
                                  }`}
                                >
                                  <DynamicIcon
                                    name={opt.icon}
                                    className={`w-4 h-4 ${isSelected ? 'text-white dark:text-zinc-950' : 'text-orange-500'}`}
                                  />
                                  <span>{opt.label}</span>
                                  {opt.cost > 0 && (
                                    <span className={`font-mono text-label-sm ${isSelected ? 'opacity-80' : 'text-zinc-500 dark:text-zinc-400'}`}>
                                      +${opt.cost}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </WaterCard>
                      )}

                      {currentStep.input_type === 'budget_timeline' && (() => {
                        const cfg = currentStep.options || {};
                        const minB = Number(cfg.minBudget ?? 1500);
                        const maxB = Number(cfg.maxBudget ?? 15000);
                        const stepB = Number(cfg.stepBudget ?? 500);
                        const currentBudget = Number(
                          answers.budget_amount ?? (estimateSummary.estimatedBase || cfg.defaultBudget || 3500)
                        );
                        const timelines = Array.isArray(cfg.timelines)
                          ? cfg.timelines
                          : ['ASAP (1–2 Weeks)', '2–4 Weeks', '1–2 Months', 'Flexible'];

                        return (
                          <WaterCard variant="lg" interactive={false} className="p-6 gap-6">
                            <div className="flex flex-col gap-3">
                              <div className="flex items-center justify-between">
                                <label htmlFor="budget-slider" className="font-headline text-title-md">
                                  Target Budget Range
                                </label>
                                <span className="font-mono text-headline-sm font-semibold text-liquid-gradient tabular-nums">
                                  ${currentBudget.toLocaleString()}
                                </span>
                              </div>
                              <input
                                id="budget-slider"
                                type="range"
                                min={minB}
                                max={maxB}
                                step={stepB}
                                value={Math.min(maxB, Math.max(minB, currentBudget))}
                                onChange={(e) => setAnswer('budget_amount', Number(e.target.value))}
                                className="w-full accent-orange-500 cursor-pointer h-2"
                              />
                              <div className="flex justify-between font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                                <span>${(minB / 1000).toFixed(1)}k</span>
                                <span>${Math.round((minB + maxB) / 2000)}k</span>
                                <span>${(maxB / 1000).toFixed(0)}k+</span>
                              </div>
                            </div>

                            <div className="flex flex-col gap-3">
                              <span className="font-headline text-title-md">Preferred Timeline</span>
                              <div className="flex flex-wrap gap-2.5">
                                {timelines.map((tl) => {
                                  const selected = (answers.timeline || '2–4 Weeks') === tl;
                                  return (
                                    <button
                                      key={tl}
                                      type="button"
                                      onClick={() => setAnswer('timeline', tl)}
                                      className={`cut-badge px-4 py-2 font-label text-label-md cursor-pointer ${
                                        selected ? 'btn-liquid' : 'btn-glass text-zinc-800 dark:text-zinc-100'
                                      }`}
                                    >
                                      {tl}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </WaterCard>
                        );
                      })()}

                      {currentStep.input_type === 'file_upload' && (
                        <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
                          <label
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              handleFileUpload(e.dataTransfer.files);
                            }}
                            className="rounded-[24px] cursor-pointer border-2 border-dashed border-orange-400/50 bg-orange-500/[0.04] dark:bg-orange-400/[0.06] p-8 text-center flex flex-col items-center gap-2.5 hover:border-orange-500 transition-colors"
                          >
                            <div className="drop-orb w-12 h-12 flex items-center justify-center text-orange-600 dark:text-orange-300">
                              {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
                            </div>
                            <p className="font-title text-title-md text-light-on-surface dark:text-white">
                              {uploading ? 'Uploading files...' : 'Drop logos, briefs, or screenshots here'}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {currentStep.options?.accepted || 'PDF, PNG, FIG, or DOCX'} up to {currentStep.options?.maxSizeMB || 25} MB
                            </p>
                            <input
                              type="file"
                              multiple
                              className="hidden"
                              onChange={(e) => handleFileUpload(e.target.files)}
                            />
                          </label>

                          {attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {attachments.map((att, idx) => (
                                <span
                                  key={idx}
                                  className="cut-badge inline-flex items-center gap-2 px-3.5 py-1.5 bg-orange-500/10 border border-orange-500/25 text-orange-600 dark:text-orange-300 font-label text-label-sm"
                                >
                                  <span>{att.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                                    className="cursor-pointer hover:text-rose-500"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}

                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md">Inspiration or current website URL (optional)</span>
                            <input
                              type="url"
                              value={answers.reference_url || ''}
                              onChange={(e) => setAnswer('reference_url', e.target.value)}
                              placeholder={currentStep.options?.placeholder || 'https://linear.app'}
                              className="glass-input w-full px-4 py-3"
                            />
                          </label>
                        </WaterCard>
                      )}

                      {currentStep.input_type === 'contact_group' && (
                        <WaterCard variant="lg" interactive={false} className="p-6 gap-4">
                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md">Full Name *</span>
                            <input
                              type="text"
                              required
                              value={answers.contact_name || ''}
                              onChange={(e) => setAnswer('contact_name', e.target.value)}
                              placeholder="Alex Morgan"
                              className="glass-input w-full px-4 py-3"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md">Verified Account Email *</span>
                            <input
                              type="email"
                              required
                              readOnly
                              value={user?.email || answers.contact_email || ''}
                              className="glass-input w-full px-4 py-3 opacity-75 cursor-not-allowed"
                            />
                            <span className="text-[11.5px] text-[var(--dim)]">
                              Locked to your signed-in account for order ownership security.
                            </span>
                          </label>
                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md">WhatsApp / Phone</span>
                            <input
                              type="tel"
                              value={answers.contact_phone || ''}
                              onChange={(e) => setAnswer('contact_phone', e.target.value)}
                              placeholder="+1 (415) 000-0000"
                              className="glass-input w-full px-4 py-3"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md">Additional Project Notes (Optional)</span>
                            <textarea
                              rows={3}
                              value={answers.project_notes || ''}
                              onChange={(e) => setAnswer('project_notes', e.target.value)}
                              placeholder="Share any key goals, integrations, or launch details..."
                              className="glass-input w-full px-4 py-3"
                            />
                          </label>
                        </WaterCard>
                      )}

                      {currentStep.input_type === 'text' && (
                        <WaterCard variant="lg" interactive={false} className="p-6">
                          <input
                            type="text"
                            value={answers[currentStep.step_key] || ''}
                            onChange={(e) => setAnswer(currentStep.step_key, e.target.value)}
                            placeholder="Type your answer..."
                            className="glass-input w-full px-4 py-3"
                          />
                        </WaterCard>
                      )}

                      {currentStep.input_type === 'textarea' && (
                        <WaterCard variant="lg" interactive={false} className="p-6">
                          <textarea
                            rows={4}
                            value={answers[currentStep.step_key] || ''}
                            onChange={(e) => setAnswer(currentStep.step_key, e.target.value)}
                            placeholder="Share your thoughts..."
                            className="glass-input w-full px-4 py-3"
                          />
                        </WaterCard>
                      )}

                      {currentStep.input_type === 'select' && (
                        <WaterCard variant="lg" interactive={false} className="p-6">
                          <select
                            value={answers[currentStep.step_key] || ''}
                            onChange={(e) => setAnswer(currentStep.step_key, e.target.value)}
                            className="glass-input w-full px-4 py-3"
                          >
                            <option value="">Select an option...</option>
                            {(Array.isArray(currentStep.options) ? currentStep.options : []).map((opt, idx) => (
                              <option key={idx} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </WaterCard>
                      )}
                      {/* Coupon / Promo Code Panel on the final step (accepts public & secret codes) */}
                      {currentIdx === visibleSteps.length - 1 && (
                        <WaterCard variant="lg" interactive={false} className="p-5 sm:p-6 gap-4 mt-4 border-[#ff5a00]/30">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Tag className="w-4 h-4 text-[#ff5a00]" />
                              <h3 className="font-headline text-title-md text-[var(--text)]">
                                Have a Coupon Code?
                              </h3>
                            </div>
                            {appliedCoupon && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11.5px] font-semibold">
                                Applied
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={couponInput}
                              onChange={(e) => {
                                setCouponInput(e.target.value.toUpperCase());
                                if (couponErr) setCouponErr('');
                              }}
                              placeholder="Enter promo or secret code"
                              disabled={Boolean(appliedCoupon)}
                              className="glass-input flex-1 px-4 py-2.5 font-mono uppercase tracking-wider disabled:opacity-70"
                            />
                            {appliedCoupon ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setAppliedCoupon(null);
                                  setCouponInput('');
                                  setCouponErr('');
                                }}
                                className="p-btn px-5 py-2.5 shrink-0"
                              >
                                <span>Remove</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={couponBusy || !couponInput.trim()}
                                onClick={() => applyCoupon()}
                                className="p-btn p-btn-primary px-6 py-2.5 shrink-0 disabled:opacity-60"
                              >
                                {couponBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                <span>Apply</span>
                              </button>
                            )}
                          </div>

                          {couponErr && (
                            <p className="text-[12.5px] text-rose-400">{couponErr}</p>
                          )}

                          {appliedCoupon && (
                            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-[13px] text-emerald-400 flex flex-wrap items-center justify-between gap-2">
                              <span>
                                <strong>{appliedCoupon.code}</strong> applied —{' '}
                                {appliedCoupon.discount_type === 'percent'
                                  ? `${Number(appliedCoupon.discount_value)}% off`
                                  : `$${Number(appliedCoupon.discount_value).toLocaleString()} off`}
                              </span>
                              <span className="font-mono font-bold">
                                -${estimateSummary.discountAmount.toLocaleString()}
                              </span>
                            </div>
                          )}

                          {/* Public Offers ONLY — secret coupons are never listed here */}
                          {publicCoupons.length > 0 && !appliedCoupon && (
                            <div className="flex flex-col gap-2 pt-1 border-t border-[var(--line)]/60">
                              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--dim)]">
                                Available Offers (tap to apply)
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {publicCoupons.map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => applyCoupon(c.code)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-[#ff5a00]/50 bg-[#ff5a00]/[0.06] hover:bg-[#ff5a00]/15 text-[12px] cursor-pointer transition-colors"
                                  >
                                    <span className="font-mono font-bold text-[#ff8a3d]">{c.code}</span>
                                    <span className="text-[var(--muted)]">
                                      {c.discount_type === 'percent'
                                        ? `${Number(c.discount_value)}% off`
                                        : `$${Number(c.discount_value).toLocaleString()} off`}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </WaterCard>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </>
              ) : (
                <WaterCard interactive={false} className="p-8 text-center text-light-on-surface-variant">
                  No active form steps configured yet.
                </WaterCard>
              )}
            </section>

            {/* Right-side Live Order Summary */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28">
              <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
                <div className="flex items-center justify-between border-b border-zinc-300/50 dark:border-white/10 pb-4">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                    Live Summary
                  </h2>
                  <span className="cut-badge px-3 py-1 bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-mono text-label-sm">
                    {submittedOrder ? submittedOrder.order_code : 'Auto-Saved'}
                  </span>
                </div>

                <div className="flex flex-col gap-4">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Selected Service
                    </span>
                    <p className="font-title text-title-md text-light-on-surface dark:text-white mt-0.5">
                      {estimateSummary.serviceTitle}
                    </p>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Features
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {estimateSummary.features.length > 0 ? (
                        estimateSummary.features.map((f) => (
                          <span
                            key={f}
                            className="cut-badge px-3 py-1 bg-orange-500/10 border border-orange-500/25 font-label text-label-sm text-orange-600 dark:text-orange-300"
                          >
                            {f}
                          </span>
                        ))
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">None selected</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Design Vibe
                    </span>
                    <p className="font-body text-body-md text-light-on-surface dark:text-white mt-0.5">
                      {estimateSummary.designVibe}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-4 border-t border-zinc-300/50 dark:border-white/10">
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {appliedCoupon ? 'Est. Total (After Discount)' : 'Est. Budget'}
                      </span>
                      <p className="font-mono text-title-lg font-semibold text-liquid-gradient tabular-nums mt-0.5">
                        {appliedCoupon ? estimateSummary.displayFinal : estimateSummary.displayBudget}
                      </p>
                      {appliedCoupon && estimateSummary.discountAmount > 0 && (
                        <p className="font-mono text-[11.5px] text-emerald-400 mt-0.5">
                          <span className="line-through text-[var(--dim)] mr-1.5">
                            {estimateSummary.displayBudget}
                          </span>
                          -{`$${estimateSummary.discountAmount.toLocaleString()}`} ({appliedCoupon.code})
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Timeline
                      </span>
                      <p className="font-mono text-title-md text-light-on-surface dark:text-white tabular-nums mt-0.5">
                        {estimateSummary.timeline}
                      </p>
                    </div>
                  </div>
                </div>
              </WaterCard>
            </aside>
          </div>
        )}
      </main>

      {/* Bottom Floating Navigation Pill */}
      {!submittedOrder && currentStep && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-full glass-panel p-2 flex items-center gap-2 shadow-[0_20px_50px_-10px_rgba(12,74,110,0.3)]">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentIdx === 0 || submitting}
            aria-label="Previous step"
            className="cut-badge btn-glass inline-flex items-center justify-center w-11 h-11 text-zinc-800 dark:text-white disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={submitting || uploading}
            className="cut-btn btn-liquid inline-flex items-center justify-center gap-2 px-7 py-2.5 font-label text-label-lg disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{currentIdx === visibleSteps.length - 1 ? 'Submit Brief' : 'Continue'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      )}
    </div>
  );
}

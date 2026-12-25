import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ChevronUp,
  Plus,
  Info,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, invokeSendEmail } from '../lib/supabase';
import { CurrencySwitcher } from '../components/CurrencySwitcher';
import {
  isValidEmail,
  isValidName,
  isValidPhone,
  sanitizeSafeUrl,
  sanitizeText,
  validateUploadFile,
} from '../lib/validation';
import {
  DEFAULT_BUDGET_OPTS,
  DEFAULT_UPLOAD_OPTS,
  PACKAGE_DEFAULTS,
  computeOrderEstimate,
  filterOptionsForProject,
  getNormalizedContactFields,
  getOptionAmount,
  matchesConditionValue,
} from '../lib/formDefaults';
import { formatDisplayMoney } from '../lib/quotationPdf';
import { BrandMark } from '../components/BrandMark';
import { DynamicIcon } from '../lib/icons';
import { WaterCard } from '../components/WaterCard';

const DRAFT_KEY = 'stackyr_order_draft_v2';
const LEGACY_DRAFT_KEY = 'stackyr_order_draft_v1';

function generateOrderCode() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100 + Math.random() * 900);
  const rand2 = Math.floor(10 + Math.random() * 90);
  return `STK-${year}-${rand}${rand2}`;
}

export function OrderStudioPage() {
  const { settings, services, formSteps, publicCoupons, loading: configLoading } = useSiteConfig();
  const { formatPrice, formatCompact, currency, rate } = useCurrency();
  const { user, profile } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSlug = searchParams.get('service');
  const preselectedCoupon = searchParams.get('coupon');

  const [answers, setAnswers] = useState(() => {
    try {
      // Remove legacy v1 draft containing obsolete feature keys/prices
      window.localStorage.removeItem(LEGACY_DRAFT_KEY);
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

  // Mobile summary drawer state
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Subtle currency-switch explanation notice (shown on both mobile & desktop when toggling INR ↔ USD)
  const prevCurrencyRef = useRef(currency);
  const [showCurrencyNote, setShowCurrencyNote] = useState(false);
  useEffect(() => {
    if (prevCurrencyRef.current !== currency) {
      prevCurrencyRef.current = currency;
      setShowCurrencyNote(true);
      const t = setTimeout(() => setShowCurrencyNote(false), 6500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [currency]);

  const regionPricingTitle =
    currency === 'INR' ? 'India Pricing (INR ₹)' : 'International Pricing (USD $)';
  const regionPricingDesc =
    currency === 'INR'
      ? 'Independent one-time development rates in INR. Domain, hosting & applicable taxes are separate.'
      : 'Independent one-time development rates in USD. Domain, hosting & applicable taxes are separate.';

  // Prefills default included pages & delivery timeline whenever a package is selected
  const applyPackageDefaults = (slug, prev) => {
    if (!slug || slug === prev.project_type) return prev;
    const defs = PACKAGE_DEFAULTS[slug];
    const next = {
      ...prev,
      project_type: slug,
      // Reset package-specific conditional selections so old values never leak/double-charge
      catalogue_scope: '',
      ecommerce_catalog: '',
      advanced_architecture: '',
      saas_architecture: '',
    };
    if (defs) {
      next.pages_scope = 'included';
      if (defs.defaultTimeline) {
        next.timeline = defs.defaultTimeline;
      }
      // Auto-select the included catalogue tier when applicable
      if (slug === 'local-shop') next.catalogue_scope = 'local-up-to-20';
      if (slug === 'restaurant-cafe') next.catalogue_scope = 'rest-up-to-30';
      if (slug === 'ecommerce-starter') next.catalogue_scope = 'ecom-s-up-to-50';
      if (slug === 'ecommerce-pro') next.catalogue_scope = 'ecom-p-up-to-250';
    }
    return next;
  };

  useEffect(() => {
    if (!preselectedSlug) return;
    setAnswers((prev) => applyPackageDefaults(preselectedSlug, prev));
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
      return matchesConditionValue(depVal, step.depends_on_value);
    });
  }, [formSteps, answers]);

  useEffect(() => {
    if (currentIdx >= visibleSteps.length && visibleSteps.length > 0) {
      setCurrentIdx(visibleSteps.length - 1);
    }
  }, [visibleSteps.length, currentIdx]);

  const currentStep = visibleSteps[currentIdx] || null;

  const fmtCurr = (amt, curr = currency) => formatDisplayMoney(amt, curr);
  const fmtCompactCurr = (amt, curr = currency) => {
    const num = Number(amt) || 0;
    if (curr === 'INR') {
      if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
      if (num >= 1000) return `₹${Math.round(num / 1000)}k`;
      return `₹${Math.round(num)}`;
    }
    if (num >= 1000) return `$${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return `$${Math.round(num)}`;
  };

  // Compact AI badge label above the question bubble
  const aiReaction = 'STACKYR AI';

  // Compact history pills for already-answered steps so user can jump back & edit
  const historyChips = useMemo(() => {
    return visibleSteps.slice(0, currentIdx).map((s, idx) => {
      const raw = answers[s.step_key];
      let summary = '';
      if (s.step_key === 'project_type' && raw) {
        if (raw === '__custom__') {
          summary = String(answers.project_type_custom || 'Custom Web').slice(0, 18);
        } else {
          const srv = services.find((sv) => sv.slug === raw);
          summary = srv?.title || String(raw).replace(/-/g, ' ');
        }
      } else if (raw === '__custom__') {
        summary = String(answers[`${s.step_key}_custom`] || 'Custom').slice(0, 18);
      } else if (Array.isArray(raw)) {
        const customTxt = String(answers[`${s.step_key}_custom`] || '').trim();
        const totalCnt = raw.length + (customTxt ? 1 : 0);
        summary = totalCnt > 0 ? `${totalCnt} selected` : 'Skipped';
      } else if (s.input_type === 'budget_timeline') {
        const activeBud = currency === 'INR'
          ? (answers.budget_amount_inr || answers.budget_amount)
          : (answers.budget_amount_usd || answers.budget_amount);
        summary = activeBud
          ? formatDisplayMoney(activeBud, currency)
          : answers.timeline || 'Budget set';
      } else if (s.input_type === 'file_upload') {
        summary = attachments.length > 0 ? `${attachments.length} file(s)` : 'No files';
      } else if (raw) {
        summary = String(raw).slice(0, 18);
      } else {
        summary = `Step ${idx + 1}`;
      }
      return { idx, label: summary };
    });
  }, [visibleSteps, currentIdx, answers, services, attachments.length, currency]);

  const estimateSummary = useMemo(() => {
    const calc = computeOrderEstimate({
      answers,
      formSteps,
      services,
      currency,
      rate,
      appliedCoupon,
    });
    const prefix = calc.isCustomQuote && calc.baseInr > 0 ? 'From ' : '';
    const displayBudget =
      calc.subtotal > 0 ? `${prefix}${formatDisplayMoney(calc.subtotal, currency)}` : 'Custom Quote';
    const displayFinal =
      calc.finalTotal > 0 ? `${prefix}${formatDisplayMoney(calc.finalTotal, currency)}` : 'Custom Quote';

    return {
      ...calc,
      displayBudget,
      displayFinal,
    };
  }, [answers, formSteps, services, appliedCoupon, currency, rate]);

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
    setAnswers((prev) => {
      if (key === 'project_type') {
        return applyPackageDefaults(value, prev);
      }
      return { ...prev, [key]: value };
    });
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
    const type = currentStep.input_type;
    const opts = currentStep.options && !Array.isArray(currentStep.options) ? currentStep.options : {};

    if (type === 'contact_group') {
      const fields = getNormalizedContactFields(currentStep.options).filter((f) => f.enabled !== false);
      for (const f of fields) {
        if (f.key === 'contact_email') continue; // Locked to verified auth email
        const val = String(answers[f.key] ?? '').trim();
        if (f.required && !val) {
          setErrorMsg(`${f.label || f.key} is required.`);
          return false;
        }
        if (val && f.key === 'contact_name' && !isValidName(val)) {
          setErrorMsg(`Please enter a valid ${f.label || 'name'} (minimum 2 characters).`);
          return false;
        }
        if (val && (f.type === 'phone' || f.key === 'contact_phone') && !isValidPhone(val)) {
          setErrorMsg(`Please enter a valid ${f.label || 'phone / WhatsApp number'} (7–15 digits).`);
          return false;
        }
        if (val && f.type === 'email' && !isValidEmail(val)) {
          setErrorMsg(`Please enter a valid email for ${f.label || f.key}.`);
          return false;
        }
        if (val && f.type === 'url' && !sanitizeSafeUrl(val)) {
          setErrorMsg(`Please enter a valid URL for ${f.label || f.key}.`);
          return false;
        }
      }
      return true;
    }

    if (type === 'file_upload') {
      if (opts.upload_enabled !== false && (opts.upload_required || currentStep.is_required) && attachments.length === 0) {
        setErrorMsg('Please upload at least one file to continue.');
        return false;
      }
      const refUrl = String(answers.reference_url || '').trim();
      if (opts.url_enabled !== false && opts.url_required && !refUrl) {
        setErrorMsg(`Please provide ${opts.url_label || 'a reference URL'}.`);
        return false;
      }
      if (refUrl && !sanitizeSafeUrl(refUrl)) {
        setErrorMsg('Please enter a valid URL starting with https:// or http://.');
        return false;
      }
      return true;
    }

    if (type === 'budget_timeline') {
      if (opts.show_timeline !== false && opts.timeline_required && !String(answers.timeline || '').trim()) {
        setErrorMsg(`Please select a ${opts.timeline_label || 'timeline'}.`);
        return false;
      }
      return true;
    }

    if (type === 'checkbox') {
      if (currentStep.is_required && !answers[currentStep.step_key]) {
        setErrorMsg('Please check the box to continue.');
        return false;
      }
      return true;
    }

    const val = answers[currentStep.step_key];
    const strVal = Array.isArray(val) ? '' : String(val ?? '').trim();
    const customText = String(answers[`${currentStep.step_key}_custom`] ?? '').trim();

    if (strVal === '__custom__' && !customText) {
      setErrorMsg('Please describe your custom requirement in the box below.');
      return false;
    }

    if (currentStep.is_required) {
      if (Array.isArray(val) && val.length === 0 && !customText) {
        setErrorMsg('Please select at least one option or add a custom note to continue.');
        return false;
      }
      if (!Array.isArray(val) && !strVal && !customText) {
        setErrorMsg('Please select or enter an answer before continuing.');
        return false;
      }
    }

    if (strVal && type === 'email' && !isValidEmail(strVal)) {
      setErrorMsg('Please enter a valid email address.');
      return false;
    }
    if (strVal && type === 'phone' && !isValidPhone(strVal)) {
      setErrorMsg('Please enter a valid phone / WhatsApp number (7–15 digits).');
      return false;
    }
    if (strVal && type === 'url' && !sanitizeSafeUrl(strVal)) {
      setErrorMsg('Please enter a valid URL starting with https:// or http://.');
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
      const budgetStr =
        estimateSummary.numericBase > 0
          ? fmtCurr(estimateSummary.numericBase)
          : '';
      const timelineStr = answers.timeline || '2–3 Weeks';

      // Always bind order ownership & email strictly to the verified authenticated JWT session
      const verifiedEmail = String(user.email || '').trim().toLowerCase();
      // Strip temporary UI-only *_custom_open flags before saving
      const cleanedAnswers = Object.fromEntries(
        Object.entries(answers).filter(([k, v]) => {
          if (k.endsWith('_custom_open')) return false;
          if (k.endsWith('_custom') && !String(v || '').trim()) return false;
          return true;
        })
      );
      const safeAnswers = {
        ...cleanedAnswers,
        preferred_currency: currency,
        exchange_rate: Number(rate) || 85,
        project_title_snapshot: estimateSummary.serviceTitle,
        included_features: estimateSummary.includedDisplay,
        line_items: estimateSummary.lineItems,
        manual_quote_items: estimateSummary.manualQuoteItems,
        is_custom_quote: estimateSummary.isCustomQuote,
        estimated_inr: estimateSummary.finalInr > 0 ? estimateSummary.finalInr : estimateSummary.baseInr || undefined,
        estimated_usd: estimateSummary.finalUsd > 0 ? estimateSummary.finalUsd : estimateSummary.baseUsd || undefined,
        final_estimate_currency: currency,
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
            ? `${fmtCurr(estimateSummary.finalTotal)} (${appliedCoupon.code} applied)`
            : budgetStr,
        timeline: timelineStr,
        coupon_code: appliedCoupon?.code || '',
        discount_amount: appliedCoupon ? estimateSummary.discountAmount : 0,
        status: 'Received',
        status_history: [
          {
            status: 'Received',
            note: appliedCoupon
              ? `Project brief logged via AI Order Studio (${currency}, Coupon ${appliedCoupon.code}: -${fmtCurr(estimateSummary.discountAmount)})`
              : `Project brief logged via AI Order Studio (${currency})`,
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
        currency,
        exchange_rate: Number(rate) || 85,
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
    <div className="relative min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <div className="peelo-hero-glow" aria-hidden="true" />

      {/* Top Waterdrop Progress Header */}
      <header className="sticky top-0 z-40 px-2.5 sm:px-6 pt-2.5 sm:pt-3">
        <div className="max-w-6xl mx-auto glass-panel overflow-hidden">
          <div className="w-full h-1.5 bg-orange-500/10 dark:bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-[#ff5a00] to-[#ff8a3d]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="px-2.5 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-3">
            <Link to="/" className="shrink-0 min-w-0 origin-left scale-[0.86] sm:scale-100">
              <BrandMark />
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <CurrencySwitcher compact />
              <span className="cut-badge px-2.5 sm:px-3.5 py-1 bg-orange-500/10 dark:bg-orange-400/15 border border-orange-500/25 font-mono text-[11px] sm:text-label-md text-orange-600 dark:text-orange-300 tabular-nums whitespace-nowrap shrink-0">
                {submittedOrder ? 'Done' : `${currentIdx + 1}/${totalSteps}`}
              </span>
            </div>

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

        {/* Animated Regional Pricing Notice when switching INR ↔ USD (Mobile & Desktop) */}
        <AnimatePresence>
          {showCurrencyNote && !submittedOrder && (
            <motion.div
              initial={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, filter: 'blur(6px)' }}
              transition={{ duration: 0.25 }}
              className="max-w-2xl mx-auto mt-2 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[#ff5a00]/40 px-3.5 py-2.5 shadow-xl flex items-start gap-2.5 text-[12px] leading-snug"
            >
              <Info className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-[var(--text)]">{regionPricingTitle}: </span>
                <span className="text-[var(--muted)]">{regionPricingDesc}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCurrencyNote(false)}
                aria-label="Dismiss pricing notice"
                className="text-[var(--dim)] hover:text-[var(--text)] cursor-pointer shrink-0 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full min-w-0 mx-auto px-3 sm:px-6 py-4 sm:py-9 pb-44 lg:pb-32">
        {configLoading && visibleSteps.length === 0 ? (
          <div className="py-24 flex items-center justify-center gap-3 text-light-on-surface-variant">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            <span>Loading AI Order Studio...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-start min-w-0">
            {/* Conversational Workspace */}
            <section className="lg:col-span-8 flex flex-col gap-5 sm:gap-6 min-w-0">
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
                  {/* Compact Answered Conversation Pills (tap to jump back & edit) */}
                  {historyChips.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
                      {historyChips.map((chip) => (
                        <button
                          key={chip.idx}
                          type="button"
                          onClick={() => {
                            setErrorMsg('');
                            setCurrentIdx(chip.idx);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] hover:border-[#ff5a00]/50 text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{chip.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* AI Architect Question Bubble — Slow Blurry Entrance First */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`q-${currentStep.step_key}`}
                      initial={{ opacity: 0, y: 24, filter: 'blur(16px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: -14, filter: 'blur(10px)' }}
                      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-start gap-2.5 sm:gap-3.5"
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.78, filter: 'blur(8px)' }}
                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="relative shrink-0 mt-0.5"
                      >
                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#ff8a3d] to-[#ff5a00] text-[#140800] flex items-center justify-center shadow-[0_10px_28px_-10px_rgba(255,90,0,0.65)]">
                          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[var(--bg)]" />
                      </motion.div>

                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        {/* Reaction Pill acknowledging previous answer */}
                        <motion.div
                          initial={{ opacity: 0, x: -12, filter: 'blur(8px)' }}
                          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.58, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                          className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-[#ff5a00]/10 border border-[#ff5a00]/25 text-[11px] font-medium text-[#ff8a3d]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#ff5a00]" />
                          <span className="truncate max-w-[260px] sm:max-w-none">{aiReaction}</span>
                        </motion.div>

                        <WaterCard
                          variant="lg"
                          interactive={false}
                          className="px-4 sm:px-6 py-4 sm:py-5 rounded-tl-md border-[#ff5a00]/25 max-w-2xl"
                        >
                          <p className="font-headline text-[19px] sm:text-[24px] leading-[1.3] text-[var(--text)] text-balance">
                            {currentStep.prompt}
                          </p>
                          {currentStep.helper_text && (
                            <motion.p
                              initial={{ opacity: 0, y: 10, filter: 'blur(10px)' }}
                              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                              transition={{ duration: 0.62, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
                              className="font-body text-[12.5px] sm:text-[13.5px] text-[var(--muted)] mt-1.5 leading-snug"
                            >
                              {currentStep.helper_text}
                            </motion.p>
                          )}
                        </WaterCard>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {errorMsg && (
                    <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 px-4 py-3 text-body-sm">
                      {errorMsg}
                    </div>
                  )}

                  {/* Dynamic Step Input — Sequential One-by-One Blurry Entrance */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStep.step_key}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, y: -12, filter: 'blur(10px)' }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {currentStep.input_type === 'cards' && (() => {
                        const customKey = `${currentStep.step_key}_custom`;
                        const isCustomSelected = answers[currentStep.step_key] === '__custom__';
                        const rawCardOpts = Array.isArray(currentStep.options) ? currentStep.options : [];
                        const cardOpts =
                          currentStep.step_key === 'project_type'
                            ? rawCardOpts
                            : filterOptionsForProject(rawCardOpts, answers.project_type);
                        return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
                          {cardOpts.map((opt, idx) => {
                            const selected = answers[currentStep.step_key] === opt.value;
                            const isProjStep = currentStep.step_key === 'project_type';
                            const liveSrv = isProjStep ? services.find((s) => s.slug === opt.value) : null;
                            const optPrice = isProjStep && liveSrv
                              ? (currency === 'INR'
                                  ? (Number(liveSrv.base_price_inr) > 0 ? Number(liveSrv.base_price_inr) : getOptionAmount(opt, 'INR', rate, 'price'))
                                  : (Number(liveSrv.base_price) > 0 ? Number(liveSrv.base_price) : getOptionAmount(opt, 'USD', rate, 'price')))
                              : getOptionAmount(opt, currency, rate, 'price');
                            const showCustomBadge = Boolean(opt.custom_quote && optPrice === 0);
                            const isCustomFrom = Boolean(opt.is_custom_quote || opt.value === 'web-app-saas');
                            return (
                              <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 18, filter: 'blur(12px)', scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
                                transition={{
                                  duration: 0.55,
                                  delay: 0.25 + Math.min(idx * 0.07, 0.49),
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className={opt.fullWidth ? 'sm:col-span-2' : ''}
                              >
                                <WaterCard
                                  as="button"
                                  type="button"
                                  onClick={() => setAnswer(currentStep.step_key, opt.value)}
                                  className={`text-left p-3.5 sm:p-5 w-full h-full cursor-pointer ${
                                    selected
                                      ? 'ring-2 ring-orange-500/75 border-orange-400/70 bg-orange-500/12 dark:bg-orange-400/15'
                                      : ''
                                  }`}
                                >
                                  <div className="flex items-start gap-3 sm:gap-4">
                                    <div className="drop-orb w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-orange-600 dark:text-orange-300 shrink-0">
                                      <DynamicIcon name={opt.icon} className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
                                        <h3 className="font-headline text-[14.5px] sm:text-title-md leading-snug text-light-on-surface dark:text-white">
                                          {liveSrv?.title || opt.label}
                                        </h3>
                                        {showCustomBadge ? (
                                          <span className="cut-badge px-2 py-0.5 bg-amber-500/15 border border-amber-500/30 font-mono text-[10.5px] text-amber-400 shrink-0">
                                            Custom Quote
                                          </span>
                                        ) : optPrice > 0 ? (
                                          <span className="cut-badge px-2 py-0.5 bg-orange-500/12 font-mono text-[11px] sm:text-label-sm text-orange-600 dark:text-orange-300 tabular-nums shrink-0">
                                            {isCustomFrom ? `From ${fmtCurr(optPrice)}` : fmtCurr(optPrice)}
                                          </span>
                                        ) : currentStep.step_key !== 'design_vibe' ? (
                                          <span className="cut-badge px-2 py-0.5 bg-emerald-500/12 font-mono text-[10.5px] text-emerald-400 shrink-0">
                                            Included
                                          </span>
                                        ) : null}
                                      </div>
                                      {(liveSrv?.short_desc || opt.desc) && (
                                        <p className="font-body text-[12.5px] sm:text-body-sm leading-snug text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                                          {liveSrv?.short_desc || opt.desc}
                                        </p>
                                      )}
                                      {isProjStep && (opt.timeline || liveSrv?.timeline || opt.included_pages) && (
                                        <p className="font-mono text-[10.5px] text-[var(--dim)] mt-1.5">
                                          {[
                                            opt.included_pages ? `${opt.included_pages} page(s)` : '',
                                            liveSrv?.timeline || opt.timeline || '',
                                          ].filter(Boolean).join(' · ')}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </WaterCard>
                              </motion.div>
                            );
                          })}

                          {/* Universal "Other / Custom" Card + Inline Input */}
                          <motion.div
                            initial={{ opacity: 0, y: 16, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{
                              duration: 0.52,
                              delay: 0.25 + Math.min(cardOpts.length * 0.07, 0.56),
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="sm:col-span-2"
                          >
                            <div
                              className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                                isCustomSelected
                                  ? 'ring-2 ring-orange-500/75 border-orange-400/70 bg-orange-500/10'
                                  : 'border-dashed border-[var(--line-hover)] bg-[var(--card)]/70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setAnswer(currentStep.step_key, '__custom__')}
                                className="w-full text-left flex items-center gap-3 cursor-pointer"
                              >
                                <span className="w-9 h-9 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/30 text-[#ff8a3d] flex items-center justify-center shrink-0">
                                  <Plus className="w-4 h-4" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-semibold text-[14px] sm:text-[15px] text-[var(--text)]">
                                    Other / Custom Option
                                  </span>
                                  <span className="block text-[12px] text-[var(--muted)]">
                                    Need something different? Type your custom requirement here.
                                  </span>
                                </span>
                              </button>
                              {isCustomSelected && (
                                <input
                                  type="text"
                                  autoFocus
                                  value={answers[customKey] || ''}
                                  onChange={(e) => setAnswer(customKey, e.target.value)}
                                  placeholder="Describe your custom option..."
                                  className="glass-input w-full mt-3 px-4 py-2.5 text-[14px]"
                                />
                              )}
                            </div>
                          </motion.div>
                        </div>
                        );
                      })()}

                      {currentStep.input_type === 'multi_chips' && (() => {
                        const customKey = `${currentStep.step_key}_custom`;
                        const customOpenKey = `${currentStep.step_key}_custom_open`;
                        const showCustom = Boolean(answers[customOpenKey] || String(answers[customKey] || '').trim());
                        const chipOpts = Array.isArray(currentStep.options) ? currentStep.options : [];
                        return (
                        <motion.div
                          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6 gap-3.5">
                            <div className="flex flex-wrap gap-2 sm:gap-2.5">
                              {chipOpts.map((opt, idx) => {
                                const isIncluded =
                                  currentStep.step_key === 'core_features' &&
                                  (estimateSummary.includedFeatureSet.has(opt.value) ||
                                    estimateSummary.disabledFeatureSet.has(opt.value));
                                const selectedList = Array.isArray(answers[currentStep.step_key])
                                  ? answers[currentStep.step_key]
                                  : [];
                                const isSelected = !isIncluded && selectedList.includes(opt.value);
                                return (
                                  <motion.button
                                    key={idx}
                                    type="button"
                                    disabled={isIncluded}
                                    title={isIncluded ? 'Already included in your selected package (₹0 / $0)' : undefined}
                                    initial={{ opacity: 0, y: 12, filter: 'blur(8px)', scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
                                    transition={{
                                      duration: 0.48,
                                      delay: 0.28 + Math.min(idx * 0.05, 0.45),
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    onClick={() => !isIncluded && toggleChip(currentStep.step_key, opt.value)}
                                    className={`cut-badge inline-flex items-center gap-1.5 sm:gap-2 min-h-[40px] px-3 sm:px-4 py-2 font-label text-[12.5px] sm:text-label-md border transition-colors ${
                                      isIncluded
                                        ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-400 cursor-not-allowed'
                                        : isSelected
                                          ? 'btn-liquid cursor-pointer'
                                          : 'btn-glass text-zinc-800 dark:text-zinc-100 cursor-pointer'
                                    }`}
                                  >
                                    <DynamicIcon
                                      name={opt.icon}
                                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                                        isIncluded
                                          ? 'text-emerald-400'
                                          : isSelected
                                            ? 'text-[#140800]'
                                            : 'text-orange-500'
                                      }`}
                                    />
                                    <span className="leading-tight">{opt.label}</span>
                                    {isIncluded ? (
                                      <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0">
                                        Included · {currency === 'INR' ? '₹0' : '$0'}
                                      </span>
                                    ) : getOptionAmount(opt, currency, rate, 'cost') > 0 ? (
                                      <span className={`font-mono text-[11px] sm:text-label-sm shrink-0 ${isSelected ? 'opacity-80' : 'text-zinc-500 dark:text-zinc-400'}`}>
                                        +{fmtCurr(getOptionAmount(opt, currency, rate, 'cost'))}
                                      </span>
                                    ) : null}
                                  </motion.button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={() => setAnswer(customOpenKey, !showCustom)}
                                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full border border-dashed text-[12.5px] sm:text-label-md font-semibold cursor-pointer transition-colors ${
                                  showCustom
                                    ? 'border-[#ff5a00] bg-[#ff5a00]/15 text-[#ff8a3d]'
                                    : 'border-[var(--line-hover)] bg-[var(--bg-elev)] text-[var(--muted)] hover:text-[var(--text)]'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5 shrink-0" />
                                <span>Add Custom Feature</span>
                              </button>
                            </div>

                            {showCustom && (
                              <div className="flex flex-col gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={answers[customKey] || ''}
                                  onChange={(e) => setAnswer(customKey, e.target.value)}
                                  placeholder="e.g. Custom ERP sync, referral program, live auction..."
                                  className="glass-input w-full px-4 py-2.5 text-[14px]"
                                />
                                <span className="text-[11px] font-mono text-amber-400">
                                  Custom feature requests are marked &ldquo;Requires Manual Quotation&rdquo;.
                                </span>
                              </div>
                            )}
                          </WaterCard>
                        </motion.div>
                        );
                      })()}

                      {currentStep.input_type === 'budget_timeline' && (() => {
                        const cfg = { ...DEFAULT_BUDGET_OPTS, ...(currentStep.options && !Array.isArray(currentStep.options) ? currentStep.options : {}) };
                        const isInr = currency === 'INR';
                        const minB = Number(isInr ? (cfg.minBudgetInr ?? 10000) : (cfg.minBudget ?? 300));
                        const maxB = Number(isInr ? (cfg.maxBudgetInr ?? 250000) : (cfg.maxBudget ?? 6000));
                        const stepB = Number(isInr ? (cfg.stepBudgetInr ?? 5000) : (cfg.stepBudget ?? 100));
                        const answerKey = isInr ? 'budget_amount_inr' : 'budget_amount_usd';
                        const fallbackDefault = isInr ? (cfg.defaultBudgetInr ?? 45000) : (cfg.defaultBudget ?? 1200);
                        const currentBudget = Number(
                          answers[answerKey] || (estimateSummary.estimatedBase > 0 ? estimateSummary.estimatedBase : fallbackDefault)
                        );
                        const timelines = Array.isArray(cfg.timelines)
                          ? cfg.timelines
                          : DEFAULT_BUDGET_OPTS.timelines;

                        return (
                          <motion.div
                            initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            transition={{ duration: 0.52, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6 gap-5 sm:gap-6">
                              {cfg.show_budget !== false && (
                                <div className="flex flex-col gap-3">
                                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <label htmlFor="budget-slider" className="font-headline text-[14.5px] sm:text-title-md text-[var(--text)]">
                                      {cfg.budget_label || 'Target Budget Range'} ({currency})
                                    </label>
                                    <span className="font-mono text-[22px] sm:text-headline-sm font-bold text-[#ff8a3d] tabular-nums">
                                      {fmtCurr(currentBudget)}
                                    </span>
                                  </div>
                                  <input
                                    id="budget-slider"
                                    type="range"
                                    min={minB}
                                    max={maxB}
                                    step={stepB}
                                    value={Math.min(maxB, Math.max(minB, currentBudget))}
                                    onChange={(e) => setAnswer(answerKey, Number(e.target.value))}
                                    className="w-full accent-orange-500 cursor-pointer h-2.5 touch-pan-x"
                                  />
                                  <div className="flex justify-between font-mono text-[11.5px] sm:text-body-sm text-light-on-surface-variant tabular-nums">
                                    <span>{fmtCompactCurr(minB)}</span>
                                    <span>{fmtCompactCurr(Math.round((minB + maxB) / 2))}</span>
                                    <span>{fmtCompactCurr(maxB)}+</span>
                                  </div>
                                  <p className="flex items-start gap-1.5 text-[11.5px] text-[var(--dim)] leading-snug pt-1">
                                    <Info className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0 mt-0.5" />
                                    <span>
                                      <strong className="text-[var(--muted)]">{regionPricingTitle}:</strong> {regionPricingDesc}
                                    </span>
                                  </p>
                                </div>
                              )}

                              {cfg.show_timeline !== false && (
                                <motion.div
                                  initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
                                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                  transition={{ duration: 0.58, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
                                  className="flex flex-col gap-3"
                                >
                                  <span className="font-headline text-title-md">
                                    {cfg.timeline_label || 'Preferred Timeline'}
                                    {cfg.timeline_required ? <span className="text-[#ff5a00] ml-1">*</span> : null}
                                  </span>
                                  <div className="flex flex-wrap gap-2.5">
                                    {timelines.map((tl, idx) => {
                                      const selected = (answers.timeline || '') === tl;
                                      return (
                                        <motion.button
                                          key={tl}
                                          type="button"
                                          initial={{ opacity: 0, y: 12, filter: 'blur(10px)', scale: 0.95 }}
                                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
                                          transition={{
                                            duration: 0.58,
                                            delay: 0.92 + idx * 0.16,
                                            ease: [0.22, 1, 0.36, 1],
                                          }}
                                          onClick={() => setAnswer('timeline', tl)}
                                          className={`cut-badge min-h-[38px] px-3.5 sm:px-4 py-1.5 sm:py-2 font-label text-[12.5px] sm:text-label-md cursor-pointer ${
                                            selected ? 'btn-liquid' : 'btn-glass text-zinc-800 dark:text-zinc-100'
                                          }`}
                                        >
                                          <span>{tl}</span>
                                        </motion.button>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </WaterCard>
                          </motion.div>
                        );
                      })()}

                      {currentStep.input_type === 'file_upload' && (() => {
                        const upCfg = { ...DEFAULT_UPLOAD_OPTS, ...(currentStep.options && !Array.isArray(currentStep.options) ? currentStep.options : {}) };
                        return (
                        <motion.div
                          initial={{ opacity: 0, y: 20, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.68, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6 gap-4 sm:gap-5">
                          {upCfg.upload_enabled !== false && (
                            <label
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault();
                                handleFileUpload(e.dataTransfer.files);
                              }}
                              className="rounded-[20px] sm:rounded-[24px] cursor-pointer border-2 border-dashed border-orange-400/50 bg-orange-500/[0.04] dark:bg-orange-400/[0.06] p-5 sm:p-8 text-center flex flex-col items-center gap-2.5 hover:border-orange-500 transition-colors"
                            >
                              <div className="drop-orb w-12 h-12 flex items-center justify-center text-orange-600 dark:text-orange-300">
                                {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
                              </div>
                              <p className="font-title text-title-md text-light-on-surface dark:text-white">
                                {uploading ? 'Uploading files...' : (upCfg.upload_label || 'Drop logos, briefs, or screenshots here')}
                                {upCfg.upload_required ? <span className="text-[#ff5a00] ml-1">*</span> : null}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {upCfg.accepted || 'PDF, PNG, FIG, or DOCX'} up to {upCfg.maxSizeMB || 10} MB
                              </p>
                              <input
                                type="file"
                                multiple
                                className="hidden"
                                onChange={(e) => handleFileUpload(e.target.files)}
                              />
                            </label>
                          )}

                          {attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {attachments.map((att, idx) => (
                                <span
                                  key={idx}
                                  className="cut-badge inline-flex items-center gap-2 max-w-full px-3 py-1.5 bg-orange-500/10 border border-orange-500/25 text-orange-600 dark:text-orange-300 font-label text-[12px] sm:text-label-sm"
                                >
                                  <span className="truncate">{att.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                                    className="cursor-pointer hover:text-rose-500 shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}

                          {upCfg.url_enabled !== false && (
                            <motion.label
                              initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
                              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                              transition={{ duration: 0.62, delay: 0.86, ease: [0.22, 1, 0.36, 1] }}
                              className="flex flex-col gap-1.5"
                            >
                              <span className="font-label text-label-md">
                                {upCfg.url_label || 'Inspiration or current website URL'}{' '}
                                {upCfg.url_required ? <span className="text-[#ff5a00]">*</span> : <span className="text-[var(--dim)] text-[12px]">(Optional)</span>}
                              </span>
                              <input
                                type="url"
                                required={Boolean(upCfg.url_required)}
                                value={answers.reference_url || ''}
                                onChange={(e) => setAnswer('reference_url', e.target.value)}
                                placeholder={upCfg.placeholder || 'https://linear.app'}
                                className="glass-input w-full px-4 py-3"
                              />
                            </motion.label>
                          )}
                        </WaterCard>
                        </motion.div>
                        );
                      })()}

                      {currentStep.input_type === 'contact_group' && (() => {
                        const cFields = getNormalizedContactFields(currentStep.options).filter((f) => f.enabled !== false);
                        return (
                        <motion.div
                          initial={{ opacity: 0, y: 20, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.62, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6 gap-4">
                          {cFields.map((f, idx) => {
                            const isEmailLocked = f.key === 'contact_email';
                            return (
                              <motion.label
                                key={f.key || idx}
                                initial={{ opacity: 0, y: 14, filter: 'blur(10px)' }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                transition={{ duration: 0.62, delay: 0.6 + idx * 0.16, ease: [0.22, 1, 0.36, 1] }}
                                className="flex flex-col gap-1.5"
                              >
                                <span className="font-label text-label-md">
                                  {f.label || f.key}{' '}
                                  {f.required || isEmailLocked ? (
                                    <span className="text-[#ff5a00]">*</span>
                                  ) : (
                                    <span className="text-[var(--dim)] text-[12px]">(Optional)</span>
                                  )}
                                </span>
                                {isEmailLocked ? (
                                  <>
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
                                  </>
                                ) : f.type === 'textarea' ? (
                                  <textarea
                                    rows={3}
                                    required={Boolean(f.required)}
                                    value={answers[f.key] || ''}
                                    onChange={(e) => setAnswer(f.key, e.target.value)}
                                    placeholder={f.placeholder || ''}
                                    className="glass-input w-full px-4 py-3"
                                  />
                                ) : (
                                  <input
                                    type={f.type === 'phone' ? 'tel' : (f.type || 'text')}
                                    required={Boolean(f.required)}
                                    value={answers[f.key] || ''}
                                    onChange={(e) => setAnswer(f.key, e.target.value)}
                                    placeholder={f.placeholder || ''}
                                    className="glass-input w-full px-4 py-3"
                                  />
                                )}
                              </motion.label>
                            );
                          })}
                        </WaterCard>
                        </motion.div>
                        );
                      })()}

                      {currentStep.input_type === 'radio' && (() => {
                        const customKey = `${currentStep.step_key}_custom`;
                        const isCustomSelected = answers[currentStep.step_key] === '__custom__';
                        const radioOpts = Array.isArray(currentStep.options) ? currentStep.options : [];
                        return (
                        <div className="flex flex-col gap-2.5 sm:gap-3">
                          {radioOpts.map((opt, idx) => {
                            const selected = answers[currentStep.step_key] === opt.value;
                            return (
                              <motion.button
                                key={idx}
                                type="button"
                                initial={{ opacity: 0, y: 14, filter: 'blur(10px)' }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                transition={{ duration: 0.48, delay: 0.25 + Math.min(idx * 0.08, 0.4), ease: [0.22, 1, 0.36, 1] }}
                                onClick={() => setAnswer(currentStep.step_key, opt.value)}
                                className={`text-left rounded-2xl border p-3.5 sm:p-4 flex items-start gap-3 cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#ff5a00]/12 border-[#ff5a00] text-[var(--text)]'
                                    : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--line-hover)]'
                                }`}
                              >
                                <span className={`w-5 h-5 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center ${
                                  selected ? 'border-[#ff5a00]' : 'border-[var(--muted)]'
                                }`}>
                                  {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#ff5a00]" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="font-semibold text-[14px] sm:text-[14.5px] leading-snug text-[var(--text)]">{opt.label}</span>
                                    {getOptionAmount(opt, currency, rate, 'price') > 0 && (
                                      <span className="font-mono text-[11px] sm:text-[11.5px] px-2 py-0.5 rounded-full bg-[#ff5a00]/12 text-[#ff8a3d] shrink-0">
                                        +{fmtCurr(getOptionAmount(opt, currency, rate, 'price'))}
                                      </span>
                                    )}
                                  </span>
                                  {opt.desc && <span className="block text-[12px] sm:text-[12.5px] leading-snug text-[var(--muted)] mt-0.5">{opt.desc}</span>}
                                </span>
                              </motion.button>
                            );
                          })}

                          {/* Universal "Other / Custom" Radio Option */}
                          <div
                            className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                              isCustomSelected
                                ? 'bg-[#ff5a00]/12 border-[#ff5a00]'
                                : 'border-dashed border-[var(--line-hover)] bg-[var(--card)]/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setAnswer(currentStep.step_key, '__custom__')}
                              className="w-full text-left flex items-center gap-3 cursor-pointer"
                            >
                              <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                                isCustomSelected ? 'border-[#ff5a00]' : 'border-[var(--muted)]'
                              }`}>
                                {isCustomSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#ff5a00]" />}
                              </span>
                              <span className="font-semibold text-[14px] text-[var(--text)]">
                                Other / Custom (Write your own)
                              </span>
                            </button>
                            {isCustomSelected && (
                              <input
                                type="text"
                                autoFocus
                                value={answers[customKey] || ''}
                                onChange={(e) => setAnswer(customKey, e.target.value)}
                                placeholder="Describe your custom choice..."
                                className="glass-input w-full mt-3 px-4 py-2.5 text-[14px]"
                              />
                            )}
                          </div>
                        </div>
                        );
                      })()}

                      {['text', 'email', 'phone', 'url', 'number', 'date'].includes(currentStep.input_type) && (
                        <motion.div
                          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.68, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6">
                          <input
                            type={currentStep.input_type === 'phone' ? 'tel' : currentStep.input_type}
                            min={currentStep.input_type === 'number' && currentStep.options?.min !== '' ? currentStep.options?.min : undefined}
                            max={currentStep.input_type === 'number' && currentStep.options?.max !== '' ? currentStep.options?.max : undefined}
                            value={answers[currentStep.step_key] || ''}
                            onChange={(e) => setAnswer(currentStep.step_key, e.target.value)}
                            placeholder={currentStep.options?.placeholder || 'Type your answer...'}
                            className="glass-input w-full px-4 py-3"
                          />
                        </WaterCard>
                        </motion.div>
                      )}

                      {currentStep.input_type === 'checkbox' && (
                        <motion.div
                          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.68, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6">
                          <label className="inline-flex items-start gap-3 cursor-pointer text-[14px] sm:text-[14.5px] text-[var(--text)]">
                            <input
                              type="checkbox"
                              checked={Boolean(answers[currentStep.step_key])}
                              onChange={(e) => setAnswer(currentStep.step_key, e.target.checked)}
                              className="w-5 h-5 mt-0.5 accent-[#ff5a00] shrink-0"
                            />
                            <span>{currentStep.options?.checkbox_label || currentStep.prompt}</span>
                          </label>
                        </WaterCard>
                        </motion.div>
                      )}

                      {currentStep.input_type === 'textarea' && (
                        <motion.div
                          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.68, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6">
                          <textarea
                            rows={4}
                            value={answers[currentStep.step_key] || ''}
                            onChange={(e) => setAnswer(currentStep.step_key, e.target.value)}
                            placeholder={currentStep.options?.placeholder || 'Share your thoughts...'}
                            className="glass-input w-full px-4 py-3"
                          />
                        </WaterCard>
                        </motion.div>
                      )}

                      {currentStep.input_type === 'select' && (
                        <motion.div
                          initial={{ opacity: 0, y: 18, filter: 'blur(12px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.68, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6">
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
                        </motion.div>
                      )}
                      {/* Coupon / Promo Code Panel on the final step (accepts public & secret codes) */}
                      {currentIdx === visibleSteps.length - 1 && (
                        <motion.div
                          initial={{ opacity: 0, y: 20, filter: 'blur(14px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.72, delay: 1.32, ease: [0.22, 1, 0.36, 1] }}
                        >
                        <WaterCard variant="lg" interactive={false} className="p-4 sm:p-6 gap-4 mt-4 border-[#ff5a00]/30">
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
                                  : `${formatPrice(appliedCoupon.discount_value)} off`}
                              </span>
                              <span className="font-mono font-bold">
                                -{fmtCurr(estimateSummary.discountAmount)}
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
                                        : `${formatPrice(c.discount_value)} off`}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </WaterCard>
                        </motion.div>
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

            {/* Right-side Live Order Summary (Desktop) */}
            <aside className="hidden lg:block lg:col-span-4 min-w-0 lg:sticky lg:top-28">
              <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
                <div className="flex items-center justify-between border-b border-zinc-300/50 dark:border-white/10 pb-4">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                    Live Summary
                  </h2>
                  <span className="cut-badge px-3 py-1 bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-mono text-label-sm">
                    {submittedOrder ? submittedOrder.order_code : 'Auto-Saved'}
                  </span>
                </div>

                <div className="flex flex-col gap-3 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-wider text-[var(--dim)]">
                        Selected Package
                      </span>
                      <p className="font-semibold text-[14.5px] text-[var(--text)]">
                        {estimateSummary.serviceTitle}
                      </p>
                      {estimateSummary.includedPagesLabel && (
                        <p className="font-mono text-[11px] text-[var(--muted)]">
                          Included: {estimateSummary.includedPagesLabel} · {estimateSummary.timeline}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Included Package Features (₹0 / $0) */}
                  {estimateSummary.includedDisplay.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {estimateSummary.includedDisplay.map((inc) => (
                        <span
                          key={inc}
                          className="px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[10.5px] text-emerald-400 font-medium"
                        >
                          {inc} · Included
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Itemized Breakdown (Single Source of Truth) */}
                  {estimateSummary.lineItems.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--line)]">
                      {estimateSummary.lineItems.map((li) => (
                        <div key={li.key} className="flex items-start justify-between gap-2 text-[12.5px]">
                          <span className="text-[var(--muted)] leading-snug min-w-0">
                            <span className="text-[var(--text)] font-medium">{li.category}:</span> {li.name}
                          </span>
                          <span className="font-mono text-[var(--text)] tabular-nums shrink-0">
                            {li.status === 'Custom Quote' ? 'Custom' : fmtCurr(li.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {estimateSummary.manualQuoteItems.length > 0 && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11.5px] text-amber-300 leading-snug">
                      <strong>Requires Manual Quotation:</strong> {estimateSummary.manualQuoteItems.join(' · ')}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5 pt-3 border-t border-[var(--line)] text-[12.5px]">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Subtotal</span>
                      <span className="font-mono text-[var(--text)] tabular-nums">{fmtCurr(estimateSummary.subtotal)}</span>
                    </div>
                    {appliedCoupon && estimateSummary.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Discount ({appliedCoupon.code})</span>
                        <span className="font-mono tabular-nums">-{fmtCurr(estimateSummary.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[11.5px] text-[var(--dim)]">
                      <span>Applicable Tax / GST</span>
                      <span>Shown separately</span>
                    </div>
                    <div className="flex items-baseline justify-between pt-2 border-t border-[var(--line)]">
                      <span className="font-semibold text-[var(--text)]">Estimated Total</span>
                      <span className="font-mono text-[20px] font-bold text-[#ff8a3d] tabular-nums">
                        {appliedCoupon ? estimateSummary.displayFinal : estimateSummary.displayBudget}
                      </span>
                    </div>
                  </div>

                  {/* Permanent Regional Pricing Info Note (Desktop Sidebar) */}
                  <div className="rounded-xl bg-[var(--bg-elev)] border border-[var(--line)] px-3 py-2.5 flex items-start gap-2 text-[11px] leading-snug text-[var(--muted)]">
                    <Info className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[var(--text)]">{regionPricingTitle}</p>
                      <p className="mt-0.5">{regionPricingDesc}</p>
                    </div>
                  </div>
                </div>
              </WaterCard>
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Live Summary Slide-Up Sheet */}
      <AnimatePresence>
        {!submittedOrder && mobileSummaryOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSummaryOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 rounded-t-[28px] bg-[var(--card)] border-t border-[var(--line)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4 max-h-[80dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <h2 className="font-serif text-[22px] text-[var(--text)]">Live Estimate Summary</h2>
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen(false)}
                  aria-label="Close summary"
                  className="w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-3 text-[13px]">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--muted)]">Selected Package</span>
                  <span className="font-semibold text-[var(--text)] text-right">{estimateSummary.serviceTitle}</span>
                </div>
                {estimateSummary.includedPagesLabel && (
                  <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                    <span className="text-[var(--muted)]">Included Pages / Timeline</span>
                    <span className="font-mono text-[var(--text)]">{estimateSummary.includedPagesLabel} · {estimateSummary.timeline}</span>
                  </div>
                )}
                {estimateSummary.includedDisplay.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {estimateSummary.includedDisplay.map((inc) => (
                      <span
                        key={inc}
                        className="px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[10.5px] text-emerald-400"
                      >
                        {inc} · Included
                      </span>
                    ))}
                  </div>
                )}
                {estimateSummary.lineItems.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--line)]">
                    {estimateSummary.lineItems.map((li) => (
                      <div key={li.key} className="flex items-start justify-between gap-2 text-[12.5px]">
                        <span className="text-[var(--muted)] leading-snug min-w-0">
                          <span className="text-[var(--text)] font-medium">{li.category}:</span> {li.name}
                        </span>
                        <span className="font-mono text-[var(--text)] tabular-nums shrink-0">
                          {li.status === 'Custom Quote' ? 'Custom' : fmtCurr(li.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {estimateSummary.manualQuoteItems.length > 0 && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11.5px] text-amber-300 leading-snug">
                    <strong>Requires Manual Quotation:</strong> {estimateSummary.manualQuoteItems.join(' · ')}
                  </div>
                )}
                <div className="flex flex-col gap-1.5 pt-2.5 border-t border-[var(--line)]">
                  <div className="flex justify-between text-[12.5px]">
                    <span className="text-[var(--muted)]">Subtotal</span>
                    <span className="font-mono text-[var(--text)] tabular-nums">{fmtCurr(estimateSummary.subtotal)}</span>
                  </div>
                  {appliedCoupon && estimateSummary.discountAmount > 0 && (
                    <div className="flex justify-between text-[12.5px] text-emerald-400">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span className="font-mono tabular-nums">-{fmtCurr(estimateSummary.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11.5px] text-[var(--dim)]">
                    <span>Applicable Tax / GST</span>
                    <span>Shown separately</span>
                  </div>
                  <div className="pt-2 border-t border-[var(--line)] flex items-baseline justify-between">
                    <span className="font-semibold text-[var(--text)]">Estimated Total</span>
                    <span className="font-mono text-[22px] font-bold text-[#ff5a00] tabular-nums">
                      {appliedCoupon ? estimateSummary.displayFinal : estimateSummary.displayBudget}
                    </span>
                  </div>
                </div>
                {/* Permanent Regional Pricing Info Note (Mobile Summary Sheet) */}
                <div className="rounded-xl bg-[var(--bg-elev)] border border-[var(--line)] px-3 py-2.5 flex items-start gap-2 text-[11px] leading-snug text-[var(--muted)]">
                  <Info className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[var(--text)]">{regionPricingTitle}</p>
                    <p className="mt-0.5">{regionPricingDesc}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Floating Navigation Pill + Mobile Estimate Trigger */}
      {!submittedOrder && currentStep && (
        <div className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md lg:w-auto flex flex-col items-center gap-2">
          {/* Mobile Compact Estimate Strip */}
          <button
            type="button"
            onClick={() => setMobileSummaryOpen(true)}
            className="lg:hidden w-full rounded-full bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] px-4 py-1.5 flex items-center justify-between gap-2 text-[12px] shadow-lg cursor-pointer"
          >
            <span className="text-[var(--muted)] truncate">
              {estimateSummary.serviceTitle}
            </span>
            <span className="inline-flex items-center gap-1 font-mono font-bold text-[#ff8a3d] shrink-0 tabular-nums">
              {appliedCoupon ? estimateSummary.displayFinal : estimateSummary.displayBudget}
              <ChevronUp className="w-3.5 h-3.5" />
            </span>
          </button>

          <div className="w-full lg:w-auto rounded-full glass-panel p-1.5 sm:p-2 flex items-center gap-2 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.45)]">
            <button
              type="button"
              onClick={handleBack}
              disabled={currentIdx === 0 || submitting}
              aria-label="Previous step"
              className="cut-badge btn-glass inline-flex items-center justify-center w-11 h-11 shrink-0 text-zinc-800 dark:text-white disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={submitting || uploading}
              className="cut-btn btn-liquid flex-1 lg:flex-none inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-2.5 font-label text-label-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{currentIdx === visibleSteps.length - 1 ? 'Submit Brief' : 'Continue'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

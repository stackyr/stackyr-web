import React, { useEffect, useState } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  Sparkles,
  Loader2,
  GitBranch,
  Copy,
  X,
  UploadCloud,
  SlidersHorizontal,
  UserCheck,
  Lock,
  Wand2,
  Info,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { DynamicIcon, ICON_OPTIONS } from '../../lib/icons';
import {
  INPUT_TYPES,
  LIST_OPTION_TYPES,
  DEFAULT_BUDGET_OPTS,
  DEFAULT_UPLOAD_OPTS,
  PRO_WEB_FORM_STEPS,
  getNormalizedContactFields,
  getOptionAmount,
  defaultOptionsForType,
} from '../../lib/formDefaults';
import { formatDisplayMoney } from '../../lib/quotationPdf';
import { WaterCard } from '../../components/WaterCard';

const SUB_FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'phone', label: 'Phone / WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'url', label: 'URL' },
  { value: 'date', label: 'Date' },
  { value: 'textarea', label: 'Long Text' },
];

export function AdminFormBuilder() {
  const { refreshConfig } = useSiteConfig();
  const { currency, rate } = useCurrency();
  const notify = useToast();
  const [steps, setSteps] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadingPreset, setLoadingPreset] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [newTimelineText, setNewTimelineText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fmtCurr = (amt) => formatDisplayMoney(amt, currency);
  const fmtCompactCurr = (amt) => {
    const num = Number(amt) || 0;
    if (currency === 'INR') {
      if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
      if (num >= 1000) return `₹${Math.round(num / 1000)}k`;
      return `₹${Math.round(num)}`;
    }
    if (num >= 1000) return `$${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return `$${Math.round(num)}`;
  };

  const normalizeDraft = (step) => {
    if (!step) return null;
    const type = step.input_type || 'text';
    let opts = step.options;
    if (LIST_OPTION_TYPES.includes(type)) {
      opts = Array.isArray(opts) ? opts : [];
    } else if (type === 'budget_timeline') {
      opts = {
        ...DEFAULT_BUDGET_OPTS,
        ...(opts && !Array.isArray(opts) ? opts : {}),
        timelines: Array.isArray(opts?.timelines) ? opts.timelines : [...DEFAULT_BUDGET_OPTS.timelines],
      };
    } else if (type === 'file_upload') {
      opts = { ...DEFAULT_UPLOAD_OPTS, ...(opts && !Array.isArray(opts) ? opts : {}) };
    } else if (type === 'contact_group') {
      opts = {
        ...(opts && !Array.isArray(opts) ? opts : {}),
        fields: getNormalizedContactFields(opts),
      };
    } else {
      opts = opts && !Array.isArray(opts) ? opts : defaultOptionsForType(type);
    }
    return { ...step, options: opts };
  };

  const loadSteps = async (focusId) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('form_steps')
      .select('*')
      .order('step_order', { ascending: true });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const list = data || [];
    setSteps(list);
    const chosen = list.find((s) => s.id === (focusId || selectedId)) || list[0] || null;
    if (chosen) {
      setSelectedId(chosen.id);
      setDraft(normalizeDraft(chosen));
    } else {
      setSelectedId(null);
      setDraft(null);
    }
  };

  useEffect(() => {
    loadSteps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectStep = (step) => {
    setSelectedId(step.id);
    setErrorMsg('');
    setDraft(normalizeDraft(step));
  };

  const handleAddStep = async (inputType = 'cards') => {
    if (!supabase) return;
    setAddMenuOpen(false);
    const tid = notify.loading('Adding new step...');
    const nextOrder = steps.length + 1;
    const key = `step_${inputType}_${Date.now().toString().slice(-4)}`;
    const defaultPrompts = {
      cards: 'Which option fits your project best?',
      multi_chips: 'Select all features you want included:',
      radio: 'Choose the option that best describes your need:',
      select: 'Pick an option from the dropdown:',
      budget_timeline: 'What is your target budget and launch timeline?',
      file_upload: 'Have any reference files or links to share?',
      contact_group: 'Where should we send your quote & updates?',
      text: 'What is your project or brand name?',
      textarea: 'Tell us more about your project goals:',
      email: 'What is the best email to reach you?',
      phone: 'What is your WhatsApp / phone number?',
      number: 'How many pages or screens do you need?',
      url: 'Share your current website or inspiration link:',
      date: 'When would you ideally like to launch?',
      checkbox: 'Please confirm before submitting:',
    };

    const { data, error } = await supabase
      .from('form_steps')
      .insert({
        step_key: key,
        step_order: nextOrder,
        prompt: defaultPrompts[inputType] || 'Your question here',
        helper_text: 'Your answer helps us tailor your proposal.',
        input_type: inputType,
        options: defaultOptionsForType(inputType),
        depends_on_key: '',
        depends_on_value: '',
        is_required: false,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message);
      notify.update(tid, 'error', error.message);
      return;
    }
    notify.update(tid, 'success', `Added new "${inputType}" step.`);
    await loadSteps(data.id);
    await refreshConfig();
  };

  const handleDuplicateStep = async (step) => {
    if (!supabase) return;
    const tid = notify.loading('Duplicating step...');
    const newKey = `${step.step_key}_copy_${Date.now().toString().slice(-3)}`;
    const { data, error } = await supabase
      .from('form_steps')
      .insert({
        step_key: newKey,
        step_order: steps.length + 1,
        prompt: `${step.prompt} (Copy)`,
        helper_text: step.helper_text || '',
        input_type: step.input_type,
        options: step.options ?? defaultOptionsForType(step.input_type),
        depends_on_key: step.depends_on_key || '',
        depends_on_value: step.depends_on_value || '',
        is_required: Boolean(step.is_required),
        is_active: Boolean(step.is_active),
      })
      .select()
      .single();

    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    notify.update(tid, 'success', 'Step duplicated!');
    await loadSteps(data.id);
    await refreshConfig();
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const curr = steps[index];
    const swap = steps[targetIdx];
    const tid = notify.loading('Reordering steps...');
    try {
      await Promise.all([
        supabase.from('form_steps').update({ step_order: targetIdx + 1 }).eq('id', curr.id),
        supabase.from('form_steps').update({ step_order: index + 1 }).eq('id', swap.id),
      ]);
      await loadSteps(curr.id);
      await refreshConfig();
      notify.update(tid, 'success', 'Step order updated.');
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Failed to reorder steps.');
    }
  };

  const handleDelete = async (step) => {
    if (!window.confirm(`Delete step "${step.step_key}" permanently?`)) return;
    const tid = notify.loading(`Deleting "${step.step_key}"...`);
    const { error } = await supabase.from('form_steps').delete().eq('id', step.id);
    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    notify.update(tid, 'success', `Deleted step "${step.step_key}".`);
    await loadSteps();
    await refreshConfig();
  };

  const handleLoadProWebPreset = async () => {
    if (!supabase) return;
    const ok = window.confirm(
      'Replace your current form steps with the complete 14-step Web-Only Quotation Brief (2025–2026 market-calibrated India INR & Global USD pricing, zero mobile apps)?\n\nExisting orders will NOT be affected.'
    );
    if (!ok) return;

    setLoadingPreset(true);
    setErrorMsg('');
    const tid = notify.loading('Installing 14-step Pro Web Brief...');
    try {
      const { error: delErr } = await supabase
        .from('form_steps')
        .delete()
        .neq('step_key', '__keep_none__');
      if (delErr) throw delErr;

      const { error: insErr } = await supabase
        .from('form_steps')
        .insert(PRO_WEB_FORM_STEPS);
      if (insErr) throw insErr;

      await loadSteps();
      await refreshConfig();
      notify.update(tid, 'success', 'Loaded 14-step Market-Calibrated Web Brief (INR & USD)!');
    } catch (err) {
      const msg = err?.message || 'Unable to load preset.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setLoadingPreset(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft || !supabase) return;
    const cleanKey = String(draft.step_key || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (!cleanKey) {
      notify.error('Step key cannot be empty.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    const tid = notify.loading(`Saving step "${cleanKey}"...`);
    try {
      const { error } = await supabase
        .from('form_steps')
        .update({
          step_key: cleanKey,
          prompt: draft.prompt.trim(),
          helper_text: draft.helper_text || '',
          input_type: draft.input_type,
          options: draft.options,
          depends_on_key: draft.depends_on_key || '',
          depends_on_value: draft.depends_on_value || '',
          is_required: Boolean(draft.is_required),
          is_active: Boolean(draft.is_active),
        })
        .eq('id', draft.id);

      if (error) throw error;
      notify.update(tid, 'success', `Saved step "${cleanKey}" live!`);
      await loadSteps(draft.id);
      await refreshConfig();
    } catch (err) {
      const msg = err?.message || 'Failed to save step.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  const isListOptions = LIST_OPTION_TYPES.includes(draft?.input_type);
  const optionsArray = Array.isArray(draft?.options) ? draft.options : [];
  const objOptions = !Array.isArray(draft?.options) && draft?.options ? draft.options : {};
  const contactFields = draft?.input_type === 'contact_group' ? getNormalizedContactFields(draft.options) : [];

  // List options CRUD + reorder
  const addOption = () => {
    const suffix = Date.now().toString().slice(-3);
    const nextItem =
      draft?.input_type === 'select'
        ? { value: `choice_${suffix}`, label: 'New Option', desc: '' }
        : draft?.input_type === 'radio'
          ? { value: `choice_${suffix}`, label: 'New Option', desc: '', price: 0, price_usd: 0, price_inr: 0 }
          : draft?.input_type === 'multi_chips'
            ? { value: `Feature ${suffix}`, label: 'New Feature', icon: 'Sparkles', cost: 140, cost_usd: 140, cost_inr: 6000 }
            : { value: `option_${suffix}`, label: 'New Card Option', desc: 'Short description...', icon: 'Sparkles', price: 699, price_usd: 699, price_inr: 29999, fullWidth: false };
    setDraft((prev) => ({
      ...prev,
      options: [...(Array.isArray(prev.options) ? prev.options : []), nextItem],
    }));
  };

  const updateOption = (idx, field, val) => {
    setDraft((prev) => {
      const next = [...(Array.isArray(prev.options) ? prev.options : [])];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, options: next };
    });
  };

  const moveOption = (idx, dir) => {
    setDraft((prev) => {
      const arr = [...(Array.isArray(prev.options) ? prev.options : [])];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, options: arr };
    });
  };

  const removeOption = (idx) => {
    setDraft((prev) => ({
      ...prev,
      options: (Array.isArray(prev.options) ? prev.options : []).filter((_, i) => i !== idx),
    }));
  };

  // Contact Group sub-fields CRUD + reorder (every single field editable: Show/Hide, Required/Optional, Label, Placeholder!)
  const updateContactField = (idx, patch) => {
    setDraft((prev) => {
      const next = getNormalizedContactFields(prev.options).map((f, i) =>
        i === idx ? { ...f, ...patch } : f
      );
      return { ...prev, options: { ...objOptions, fields: next } };
    });
  };

  const addContactField = () => {
    const suffix = Date.now().toString().slice(-3);
    const next = [
      ...contactFields,
      {
        key: `custom_field_${suffix}`,
        label: 'Company / Brand Name',
        type: 'text',
        placeholder: 'Enter details...',
        enabled: true,
        required: false,
        locked: false,
      },
    ];
    setDraft((prev) => ({ ...prev, options: { ...objOptions, fields: next } }));
  };

  const moveContactField = (idx, dir) => {
    const arr = [...contactFields];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setDraft((prev) => ({ ...prev, options: { ...objOptions, fields: arr } }));
  };

  const removeContactField = (idx) => {
    const f = contactFields[idx];
    if (f?.key === 'contact_email') {
      notify.error('Email field cannot be removed (needed for order tracking). You can toggle Lock or rename it.');
      return;
    }
    const next = contactFields.filter((_, i) => i !== idx);
    setDraft((prev) => ({ ...prev, options: { ...objOptions, fields: next } }));
  };

  // Timeline helpers
  const addTimeline = () => {
    const clean = newTimelineText.trim();
    if (!clean) return;
    const current = Array.isArray(objOptions.timelines) ? objOptions.timelines : [];
    if (current.includes(clean)) return;
    setDraft((prev) => ({ ...prev, options: { ...objOptions, timelines: [...current, clean] } }));
    setNewTimelineText('');
  };

  const removeTimeline = (idx) => {
    const current = Array.isArray(objOptions.timelines) ? objOptions.timelines : [];
    setDraft((prev) => ({ ...prev, options: { ...objOptions, timelines: current.filter((_, i) => i !== idx) } }));
  };

  const parentStep = steps.find((s) => s.step_key === draft?.depends_on_key);
  const parentOptions = Array.isArray(parentStep?.options) ? parentStep.options : [];

  return (
    <div className="flex flex-col gap-5 sm:gap-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[30px] sm:text-[36px] leading-tight text-[var(--text)]">
            Form <span className="text-[#ff5a00]">Builder</span>
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-1">
            Full control over every step, input type, sub-field (Name, Email, WhatsApp, Notes + custom), labels, placeholders &amp; Required/Optional rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loadingPreset}
            onClick={handleLoadProWebPreset}
            className="p-btn px-4 py-2.5 text-[13px] w-full sm:w-auto disabled:opacity-60"
            title="Loads all 14 web-only quotation steps with 2025–2026 market-calibrated INR & USD pricing"
          >
            {loadingPreset ? <Loader2 className="w-4 h-4 animate-spin text-[#ff5a00]" /> : <Wand2 className="w-4 h-4 text-[#ff5a00]" />}
            <span>{loadingPreset ? 'Loading...' : 'Load Pro Web Brief (14 Steps)'}</span>
          </button>

          <div className="relative w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setAddMenuOpen((v) => !v)}
              className="p-btn p-btn-primary px-5 py-2.5 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Step</span>
            </button>

          {addMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setAddMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-2 z-50 w-72 max-h-[68dvh] overflow-y-auto rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-2xl p-2 flex flex-col gap-0.5">
                <p className="px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--dim)]">
                  Choose Input Type ({INPUT_TYPES.length})
                </p>
                {INPUT_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => handleAddStep(t.value)}
                    className="text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-elev)] cursor-pointer transition-colors"
                  >
                    <p className="text-[13px] font-semibold text-[var(--text)]">{t.label}</p>
                    <p className="text-[11px] text-[var(--muted)]">{t.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}
          </div>
        </div>
      </div>

      {/* Why INR & USD are priced separately (PPP Guide) */}
      <div className="rounded-2xl border border-[#ff5a00]/25 bg-[#ff5a00]/[0.06] px-4 py-3 flex items-start gap-3 text-[12.5px] leading-relaxed text-[var(--muted)]">
        <Info className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[var(--text)]">Why separate INR (₹) &amp; USD ($) pricing?</strong>{' '}
          India domestic budgets follow local Purchasing Power Parity (e.g. Business Site ₹29,999), while international clients benchmark against higher Western agency rates and include FX/gateway fees &amp; cross-timezone support (e.g. $699 — moderately higher, never overpriced). Set both fields independently on every option!
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 text-[13.5px]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* LEFT: Step Queue */}
        <div className="xl:col-span-4 flex flex-col gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)] px-1">
            Steps ({steps.length})
          </span>

          {steps.length === 0 ? (
            <WaterCard interactive={false} className="p-8 text-center text-[var(--muted)] gap-3 items-center">
              <p>No form steps yet.</p>
              <button type="button" onClick={() => handleAddStep('cards')} className="p-btn p-btn-primary px-5 py-2">
                <Plus className="w-4 h-4" />
                <span>Create First Step</span>
              </button>
            </WaterCard>
          ) : (
            steps.map((step, idx) => {
              const isSelected = selectedId === step.id;
              return (
                <WaterCard
                  key={step.id}
                  onClick={() => selectStep(step)}
                  className={`cursor-pointer p-3.5 transition-all ${
                    isSelected
                      ? 'ring-2 ring-[#ff5a00]/80 border-[#ff5a00]/70 bg-[#ff5a00]/[0.05]'
                      : 'hover:border-[var(--line-hover)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="w-6 h-6 rounded-full bg-[#ff5a00] text-[#140800] font-mono text-[11.5px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-[12px] font-semibold text-[var(--text)] truncate">
                          {step.step_key}
                        </span>
                        {step.depends_on_key && (
                          <GitBranch className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0" />
                        )}
                        <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold ${
                          step.is_required
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-[var(--card-2)] text-[var(--dim)]'
                        }`}>
                          {step.is_required ? 'Required' : 'Optional'}
                        </span>
                        {!step.is_active && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 text-[9.5px] font-semibold">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[var(--muted)] truncate mt-1.5">{step.prompt}</p>
                      <span className="inline-block font-mono text-[10px] uppercase tracking-wider text-[var(--dim)] mt-0.5">
                        {step.input_type.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move up">
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button type="button" disabled={idx === steps.length - 1} onClick={() => handleMove(idx, 1)} className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move down">
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => handleDuplicateStep(step)} className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center cursor-pointer text-[var(--muted)] hover:text-[#ff8a3d]" aria-label="Duplicate step">
                          <Copy className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => handleDelete(step)} className="w-7 h-7 rounded-full border border-rose-500/25 bg-rose-500/10 inline-flex items-center justify-center cursor-pointer text-rose-400 hover:bg-rose-500/20" aria-label="Delete step">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </WaterCard>
              );
            })
          )}
        </div>

        {/* RIGHT: Editor + Live Preview */}
        {draft && (
          <div className="xl:col-span-8 flex flex-col gap-5">
            <WaterCard as="form" onSubmit={handleSave} variant="lg" interactive={false} className="p-5 sm:p-6 gap-5">
              {/* Prominent Required / Optional + Visibility Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
                <div className="inline-flex p-1 rounded-full bg-[var(--bg-elev)] border border-[var(--line)]">
                  {[
                    { val: true, label: 'Required' },
                    { val: false, label: 'Optional' },
                  ].map((opt) => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => setDraft({ ...draft, is_required: opt.val })}
                      className={`px-4 py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors ${
                        Boolean(draft.is_required) === opt.val
                          ? 'bg-[#ff5a00] text-[#140800]'
                          : 'text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer px-3.5 py-1.5 rounded-full bg-[var(--bg-elev)] border border-[var(--line)] text-[12.5px] font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.is_active)}
                    onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                    className="w-4 h-4 accent-[#ff5a00]"
                  />
                  <span>{draft.is_active ? 'Visible in Order Form' : 'Hidden'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Step Key (Unique ID)</span>
                  <input
                    type="text"
                    required
                    value={draft.step_key}
                    onChange={(e) => setDraft({ ...draft, step_key: e.target.value })}
                    className="glass-input px-4 py-2.5 font-mono text-[13.5px]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Input Type</span>
                  <select
                    value={draft.input_type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setDraft({
                        ...draft,
                        input_type: nextType,
                        options: defaultOptionsForType(nextType),
                      });
                    }}
                    className="glass-input px-4 py-2.5 text-[14px]"
                  >
                    {INPUT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">AI Question / Prompt *</span>
                <input
                  type="text"
                  required
                  value={draft.prompt}
                  onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                  className="glass-input px-4 py-2.5 text-[15px]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">Helper Subtext (Optional)</span>
                <input
                  type="text"
                  value={draft.helper_text || ''}
                  onChange={(e) => setDraft({ ...draft, helper_text: e.target.value })}
                  className="glass-input px-4 py-2.5 text-[14px]"
                />
              </label>

              {/* Smart Conditional Branching */}
              <div className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text)]">
                  <GitBranch className="w-4 h-4 text-[#ff8a3d]" />
                  <span>Conditional Branching (Optional)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11.5px] text-[var(--muted)]">Show Only When Step</span>
                    <select
                      value={draft.depends_on_key || ''}
                      onChange={(e) => setDraft({ ...draft, depends_on_key: e.target.value, depends_on_value: '' })}
                      className="glass-input px-3.5 py-2 text-[13.5px]"
                    >
                      <option value="">Always show (no condition)</option>
                      {steps.filter((s) => s.id !== draft.id).map((s) => (
                        <option key={s.id} value={s.step_key}>{s.step_key}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11.5px] text-[var(--muted)]">Equals Answer Value</span>
                    {parentOptions.length > 0 ? (
                      <select
                        value={draft.depends_on_value || ''}
                        onChange={(e) => setDraft({ ...draft, depends_on_value: e.target.value })}
                        className="glass-input px-3.5 py-2 font-mono text-[13px]"
                      >
                        <option value="">Any non-empty answer</option>
                        {parentOptions.map((po, i) => (
                          <option key={i} value={po.value}>
                            {po.label || po.value} ({po.value})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        disabled={!draft.depends_on_key}
                        value={draft.depends_on_value || ''}
                        onChange={(e) => setDraft({ ...draft, depends_on_value: e.target.value })}
                        placeholder="e.g. web-app-saas"
                        className="glass-input px-3.5 py-2 font-mono text-[13px] disabled:opacity-50"
                      />
                    )}
                  </label>
                </div>
              </div>

              {/* ============ FULL CONTACT DETAILS SUB-FIELDS EDITOR ============ */}
              {draft.input_type === 'contact_group' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#ff8a3d]" />
                      <span className="font-semibold text-[14.5px] text-[var(--text)]">
                        Contact Fields ({contactFields.length}) — Every Field Editable
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={addContactField}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/35 text-[#ff8a3d] text-[12.5px] font-semibold cursor-pointer hover:bg-[#ff5a00]/25"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Custom Field</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {contactFields.map((f, idx) => (
                      <div key={idx} className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11.5px] font-bold text-[#ff8a3d]">{f.key}</span>
                            {f.locked && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--line)] text-[10.5px] text-[var(--muted)]">
                                <Lock className="w-2.5 h-2.5" /> Account Locked
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveContactField(idx, -1)}
                              className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === contactFields.length - 1}
                              onClick={() => moveContactField(idx, 1)}
                              className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            {f.key !== 'contact_email' && (
                              <button
                                type="button"
                                onClick={() => removeContactField(idx)}
                                className="w-7 h-7 rounded-full bg-rose-500/10 border border-rose-500/25 inline-flex items-center justify-center text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <label className="flex flex-col gap-1">
                            <span className="text-[11px] text-[var(--dim)]">Field Label</span>
                            <input
                              type="text"
                              value={f.label || ''}
                              onChange={(e) => updateContactField(idx, { label: e.target.value })}
                              className="glass-input px-3 py-1.5 text-[13px]"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[11px] text-[var(--dim)]">Field Key</span>
                            <input
                              type="text"
                              disabled={['contact_name', 'contact_email', 'contact_phone', 'project_notes'].includes(f.key)}
                              value={f.key || ''}
                              onChange={(e) =>
                                updateContactField(idx, {
                                  key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                                })
                              }
                              className="glass-input px-3 py-1.5 font-mono text-[12.5px] disabled:opacity-60"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[11px] text-[var(--dim)]">Input Type</span>
                            <select
                              disabled={f.key === 'contact_email'}
                              value={f.type || 'text'}
                              onChange={(e) => updateContactField(idx, { type: e.target.value })}
                              className="glass-input px-3 py-1.5 text-[13px] disabled:opacity-60"
                            >
                              {SUB_FIELD_TYPES.map((st) => (
                                <option key={st.value} value={st.value}>{st.label}</option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--dim)]">Placeholder</span>
                          <input
                            type="text"
                            value={f.placeholder || ''}
                            onChange={(e) => updateContactField(idx, { placeholder: e.target.value })}
                            className="glass-input px-3 py-1.5 text-[13px]"
                          />
                        </label>

                        {/* Individual Show/Hide & Required/Optional toggles for THIS field */}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <label className="inline-flex items-center gap-2 text-[12.5px] cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={f.key === 'contact_email'}
                              checked={f.enabled !== false}
                              onChange={(e) => updateContactField(idx, { enabled: e.target.checked })}
                              className="w-4 h-4 accent-[#ff5a00]"
                            />
                            <span>Show Field</span>
                          </label>

                          <div className="inline-flex p-0.5 rounded-full bg-[var(--card)] border border-[var(--line)]">
                            {[
                              { val: true, label: 'Required' },
                              { val: false, label: 'Optional' },
                            ].map((opt) => (
                              <button
                                key={String(opt.val)}
                                type="button"
                                disabled={f.key === 'contact_email'}
                                onClick={() => updateContactField(idx, { required: opt.val })}
                                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer disabled:opacity-60 transition-colors ${
                                  Boolean(f.required) === opt.val
                                    ? 'bg-[#ff5a00] text-[#140800]'
                                    : 'text-[var(--muted)]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ============ LIST OPTIONS EDITOR: cards / multi_chips / radio / select ============ */}
              {isListOptions && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14.5px] text-[var(--text)]">
                      Options ({optionsArray.length})
                    </span>
                    <button
                      type="button"
                      onClick={addOption}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/35 text-[#ff8a3d] text-[12.5px] font-semibold cursor-pointer hover:bg-[#ff5a00]/25"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  </div>

                  {optionsArray.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-center text-[13px] text-[var(--muted)]">
                      No options yet. Click <strong>Add Option</strong> to create choices.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {optionsArray.map((opt, idx) => (
                        <div key={idx} className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-mono text-[11.5px] text-[var(--muted)]">
                              <DynamicIcon name={opt.icon || 'Sparkles'} className="w-4 h-4 text-[#ff8a3d]" />
                              Option #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button type="button" disabled={idx === 0} onClick={() => moveOption(idx, -1)} className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button type="button" disabled={idx === optionsArray.length - 1} onClick={() => moveOption(idx, 1)} className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer">
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => removeOption(idx)} className="w-7 h-7 rounded-full bg-rose-500/10 border border-rose-500/25 inline-flex items-center justify-center text-rose-400 cursor-pointer">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Display Label</span>
                              <input type="text" value={opt.label || ''} onChange={(e) => updateOption(idx, 'label', e.target.value)} className="glass-input px-3 py-2 text-[13.5px]" />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Saved Value Key</span>
                              <input type="text" value={opt.value || ''} onChange={(e) => updateOption(idx, 'value', e.target.value)} className="glass-input px-3 py-2 font-mono text-[13px]" />
                            </label>
                          </div>

                          {(draft.input_type === 'cards' || draft.input_type === 'radio') && (
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Description (Optional)</span>
                              <input type="text" value={opt.desc || ''} onChange={(e) => updateOption(idx, 'desc', e.target.value)} className="glass-input px-3 py-2 text-[13.5px]" />
                            </label>
                          )}

                          {(draft.input_type === 'cards' || draft.input_type === 'multi_chips' || draft.input_type === 'radio') && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                              {(draft.input_type === 'cards' || draft.input_type === 'multi_chips') && (
                                <label className="flex flex-col gap-1">
                                  <span className="text-[11px] text-[var(--dim)]">Icon</span>
                                  <select value={opt.icon || 'Sparkles'} onChange={(e) => updateOption(idx, 'icon', e.target.value)} className="glass-input px-3 py-2 text-[13px]">
                                    {ICON_OPTIONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                                  </select>
                                </label>
                              )}
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-[#ff8a3d] font-semibold">
                                  {draft.input_type === 'multi_chips' ? 'India Add-on (INR ₹)' : 'India Price (INR ₹)'}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  value={
                                    draft.input_type === 'multi_chips'
                                      ? (opt.cost_inr ?? '')
                                      : (opt.price_inr ?? '')
                                  }
                                  placeholder="e.g. 29999"
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    updateOption(
                                      idx,
                                      draft.input_type === 'multi_chips' ? 'cost_inr' : 'price_inr',
                                      raw === '' ? '' : Number(raw)
                                    );
                                  }}
                                  className="glass-input px-3 py-2 font-mono text-[13px]"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-emerald-400 font-semibold">
                                  {draft.input_type === 'multi_chips' ? 'Global Add-on (USD $)' : 'Global Price (USD $)'}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  value={
                                    draft.input_type === 'multi_chips'
                                      ? (opt.cost_usd ?? opt.cost ?? 0)
                                      : (opt.price_usd ?? opt.price ?? 0)
                                  }
                                  onChange={(e) => {
                                    const num = Number(e.target.value) || 0;
                                    const isChip = draft.input_type === 'multi_chips';
                                    setDraft((prev) => {
                                      const next = [...(Array.isArray(prev.options) ? prev.options : [])];
                                      next[idx] = {
                                        ...next[idx],
                                        ...(isChip
                                          ? { cost: num, cost_usd: num }
                                          : { price: num, price_usd: num }),
                                      };
                                      return { ...prev, options: next };
                                    });
                                  }}
                                  className="glass-input px-3 py-2 font-mono text-[13px]"
                                />
                              </label>
                              {draft.input_type === 'cards' && (
                                <label className="inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-[var(--line)] bg-[var(--card)] cursor-pointer text-[12.5px]">
                                  <input type="checkbox" checked={Boolean(opt.fullWidth)} onChange={(e) => updateOption(idx, 'fullWidth', e.target.checked)} className="w-4 h-4 accent-[#ff5a00]" />
                                  <span>Full-Width</span>
                                </label>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ============ BUDGET & TIMELINE EDITOR ============ */}
              {draft.input_type === 'budget_timeline' && (
                <div className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-[14px]">
                      <SlidersHorizontal className="w-4 h-4 text-[#ff8a3d]" />
                      <span>Budget Slider</span>
                    </div>
                    <label className="inline-flex items-center gap-2 text-[12.5px] cursor-pointer">
                      <input type="checkbox" checked={objOptions.show_budget !== false} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, show_budget: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                      <span>Show Slider</span>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Budget Label</span>
                    <input type="text" value={objOptions.budget_label ?? DEFAULT_BUDGET_OPTS.budget_label} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, budget_label: e.target.value } })} className="glass-input px-3 py-2 text-[13px]" />
                  </label>

                  <div className="flex flex-col gap-2">
                    <span className="text-[11.5px] font-semibold text-[#ff8a3d]">India Budget Slider (INR ₹)</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { key: 'minBudgetInr', label: 'Min (₹)' },
                        { key: 'maxBudgetInr', label: 'Max (₹)' },
                        { key: 'stepBudgetInr', label: 'Step (₹)' },
                        { key: 'defaultBudgetInr', label: 'Default (₹)' },
                      ].map((f) => (
                        <label key={f.key} className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--dim)]">{f.label}</span>
                          <input
                            type="number"
                            value={objOptions[f.key] ?? DEFAULT_BUDGET_OPTS[f.key]}
                            onChange={(e) => setDraft({ ...draft, options: { ...objOptions, [f.key]: Number(e.target.value) || 0 } })}
                            className="glass-input px-3 py-2 font-mono text-[13px]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-[var(--line)]/60">
                    <span className="text-[11.5px] font-semibold text-emerald-400">International Budget Slider (USD $)</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { key: 'minBudget', label: 'Min ($)' },
                        { key: 'maxBudget', label: 'Max ($)' },
                        { key: 'stepBudget', label: 'Step ($)' },
                        { key: 'defaultBudget', label: 'Default ($)' },
                      ].map((f) => (
                        <label key={f.key} className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--dim)]">{f.label}</span>
                          <input
                            type="number"
                            value={objOptions[f.key] ?? DEFAULT_BUDGET_OPTS[f.key]}
                            onChange={(e) => setDraft({ ...draft, options: { ...objOptions, [f.key]: Number(e.target.value) || 0 } })}
                            className="glass-input px-3 py-2 font-mono text-[13px]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-3 border-t border-[var(--line)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">Timeline Pills</span>
                      <div className="flex items-center gap-3 text-[12px]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="checkbox" checked={objOptions.show_timeline !== false} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, show_timeline: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                          <span>Show</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="checkbox" checked={Boolean(objOptions.timeline_required)} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, timeline_required: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                          <span>Required</span>
                        </label>
                      </div>
                    </div>
                    <input type="text" value={objOptions.timeline_label ?? DEFAULT_BUDGET_OPTS.timeline_label} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, timeline_label: e.target.value } })} placeholder="Timeline heading label" className="glass-input px-3 py-2 text-[13px]" />
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(objOptions.timelines) ? objOptions.timelines : []).map((tl, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff5a00]/12 border border-[#ff5a00]/30 text-[12.5px]">
                          <span>{tl}</span>
                          <button type="button" onClick={() => removeTimeline(i)} className="text-[var(--muted)] hover:text-rose-400 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input type="text" value={newTimelineText} onChange={(e) => setNewTimelineText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTimeline(); } }} placeholder="Add timeline e.g. 3–6 Months" className="glass-input flex-1 px-3 py-2 text-[13px]" />
                      <button type="button" onClick={addTimeline} className="p-btn px-4 py-2 shrink-0"><Plus className="w-3.5 h-3.5" /><span>Add</span></button>
                    </div>
                  </div>
                </div>
              )}

              {/* ============ FILE UPLOAD & URL EDITOR (Both individually Required/Optional!) ============ */}
              {draft.input_type === 'file_upload' && (
                <div className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[13.5px]">File Upload Box</span>
                    <div className="flex items-center gap-3 text-[12px]">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={objOptions.upload_enabled !== false} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, upload_enabled: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                        <span>Show</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={Boolean(objOptions.upload_required)} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, upload_required: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                        <span>Required</span>
                      </label>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="sm:col-span-2 flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--dim)]">Accepted Formats Label</span>
                      <input type="text" value={objOptions.accepted || ''} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, accepted: e.target.value } })} className="glass-input px-3 py-2 text-[13px]" />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--dim)]">Max Size (MB)</span>
                      <input type="number" min="1" max="50" value={objOptions.maxSizeMB ?? 10} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, maxSizeMB: Number(e.target.value) || 10 } })} className="glass-input px-3 py-2 font-mono text-[13px]" />
                    </label>
                  </div>

                  <div className="pt-3 border-t border-[var(--line)] flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[13.5px]">Reference URL Field</span>
                      <div className="flex items-center gap-3 text-[12px]">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="checkbox" checked={objOptions.url_enabled !== false} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, url_enabled: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                          <span>Show</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="checkbox" checked={Boolean(objOptions.url_required)} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, url_required: e.target.checked } })} className="w-4 h-4 accent-[#ff5a00]" />
                          <span>Required</span>
                        </label>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input type="text" value={objOptions.url_label ?? DEFAULT_UPLOAD_OPTS.url_label} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, url_label: e.target.value } })} placeholder="URL field label" className="glass-input px-3 py-2 text-[13px]" />
                      <input type="text" value={objOptions.placeholder || ''} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, placeholder: e.target.value } })} placeholder="https://linear.app" className="glass-input px-3 py-2 text-[13px]" />
                    </div>
                  </div>
                </div>
              )}

              {/* ============ SINGLE-INPUT PLACEHOLDER / MIN-MAX / CHECKBOX LABEL ============ */}
              {['text', 'textarea', 'email', 'phone', 'url'].includes(draft.input_type) && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Placeholder Text</span>
                  <input
                    type="text"
                    value={objOptions.placeholder || ''}
                    onChange={(e) => setDraft({ ...draft, options: { ...objOptions, placeholder: e.target.value } })}
                    className="glass-input px-4 py-2.5 text-[14px]"
                  />
                </label>
              )}

              {draft.input_type === 'number' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Placeholder</span>
                    <input type="text" value={objOptions.placeholder || ''} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, placeholder: e.target.value } })} className="glass-input px-3 py-2 text-[13px]" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Min (Optional)</span>
                    <input type="number" value={objOptions.min ?? ''} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, min: e.target.value } })} className="glass-input px-3 py-2 font-mono text-[13px]" />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Max (Optional)</span>
                    <input type="number" value={objOptions.max ?? ''} onChange={(e) => setDraft({ ...draft, options: { ...objOptions, max: e.target.value } })} className="glass-input px-3 py-2 font-mono text-[13px]" />
                  </label>
                </div>
              )}

              {draft.input_type === 'checkbox' && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Checkbox Statement Text</span>
                  <input
                    type="text"
                    value={objOptions.checkbox_label || ''}
                    onChange={(e) => setDraft({ ...draft, options: { ...objOptions, checkbox_label: e.target.value } })}
                    placeholder="I confirm the details above are accurate."
                    className="glass-input px-4 py-2.5 text-[14px]"
                  />
                </label>
              )}

              {/* Sticky Bottom Save Bar */}
              <div className="sticky bottom-3 z-30 -mx-2 sm:-mx-3 px-4 py-3 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12.5px] text-[var(--muted)]">
                  {draft.is_required ? 'Required step' : 'Optional step'} · {draft.is_active ? 'Live' : 'Hidden'}
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="cut-btn btn-liquid w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 font-label text-label-md cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Saving...' : 'Save Step'}</span>
                </button>
              </div>
            </WaterCard>

            {/* Live Preview */}
            <WaterCard variant="lg" interactive={false} className="p-5 sm:p-6 gap-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#ff8a3d]">
                Live Order Studio Preview
              </span>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#ff8a3d] to-[#ff5a00] text-[#140800] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="rounded-2xl rounded-tl-md bg-[var(--bg-elev)] border border-[var(--line)] px-4 py-3 max-w-xl">
                  <p className="font-semibold text-[15.5px] text-[var(--text)]">
                    {draft.prompt}{' '}
                    {draft.is_required && <span className="text-[#ff5a00]">*</span>}
                  </p>
                  {draft.helper_text && <p className="text-[12.5px] text-[var(--muted)] mt-1">{draft.helper_text}</p>}
                </div>
              </div>

              {draft.input_type === 'cards' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-0 sm:pl-13">
                  {optionsArray.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex items-start gap-3 ${opt.fullWidth ? 'sm:col-span-2' : ''}`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#ff5a00]/12 border border-[#ff5a00]/30 text-[#ff8a3d] flex items-center justify-center shrink-0">
                        <DynamicIcon name={opt.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[14px] text-[var(--text)] truncate">{opt.label || opt.value}</span>
                          {getOptionAmount(opt, currency, rate, 'price') > 0 && (
                            <span className="font-mono text-[11.5px] px-2 py-0.5 rounded-full bg-[#ff5a00]/12 text-[#ff8a3d] shrink-0">
                              {fmtCurr(getOptionAmount(opt, currency, rate, 'price'))}
                            </span>
                          )}
                        </div>
                        {opt.desc && <p className="text-[12px] text-[var(--muted)] mt-0.5 line-clamp-2">{opt.desc}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {draft.input_type === 'multi_chips' && (
                <div className="flex flex-wrap gap-2 pl-0 sm:pl-13">
                  {optionsArray.map((opt, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12.5px] text-[var(--text)]">
                      <DynamicIcon name={opt.icon} className="w-3.5 h-3.5 text-[#ff8a3d]" />
                      <span>{opt.label || opt.value}</span>
                      {getOptionAmount(opt, currency, rate, 'cost') > 0 && (
                        <span className="font-mono text-[11px] text-[var(--muted)]">+{fmtCurr(getOptionAmount(opt, currency, rate, 'cost'))}</span>
                      )}
                    </span>
                  ))}
                </div>
              )}

              {draft.input_type === 'radio' && (
                <div className="flex flex-col gap-2 pl-0 sm:pl-13">
                  {optionsArray.map((opt, idx) => (
                    <div key={idx} className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-4 py-2.5 flex items-start gap-2.5 text-[13px]">
                      <span className="w-4 h-4 rounded-full border-2 border-[var(--muted)] mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--text)]">{opt.label || opt.value}</span>
                          {getOptionAmount(opt, currency, rate, 'price') > 0 && (
                            <span className="font-mono text-[11px] text-[#ff8a3d] shrink-0">
                              +{fmtCurr(getOptionAmount(opt, currency, rate, 'price'))}
                            </span>
                          )}
                        </div>
                        {opt.desc && <p className="text-[11.5px] text-[var(--muted)]">{opt.desc}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {draft.input_type === 'select' && (
                <div className="pl-0 sm:pl-13">
                  <select disabled className="glass-input w-full px-4 py-2.5 text-[13.5px] opacity-80">
                    <option>Select an option...</option>
                    {optionsArray.map((opt, idx) => (
                      <option key={idx}>{opt.label || opt.value}</option>
                    ))}
                  </select>
                </div>
              )}

              {draft.input_type === 'budget_timeline' && (
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3">
                  {objOptions.show_budget !== false && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-[var(--text)]">{objOptions.budget_label || 'Target Budget Range'}</span>
                        <span className="font-mono font-bold text-[#ff8a3d]">
                          {fmtCurr(currency === 'INR' ? (objOptions.defaultBudgetInr ?? 45000) : (objOptions.defaultBudget ?? 1200))}
                        </span>
                      </div>
                      <input type="range" readOnly min={0} max={100} value={35} className="w-full accent-[#ff5a00]" />
                      <div className="flex justify-between font-mono text-[11px] text-[var(--dim)]">
                        <span>{fmtCompactCurr(currency === 'INR' ? (objOptions.minBudgetInr ?? 10000) : (objOptions.minBudget ?? 300))}</span>
                        <span>{fmtCompactCurr(currency === 'INR' ? (objOptions.maxBudgetInr ?? 250000) : (objOptions.maxBudget ?? 6000))}+</span>
                      </div>
                    </div>
                  )}
                  {objOptions.show_timeline !== false && (
                    <div className="flex flex-col gap-2 pt-2 border-t border-[var(--line)]">
                      <span className="text-[12.5px] font-semibold text-[var(--text)]">
                        {objOptions.timeline_label || 'Preferred Timeline'}
                        {objOptions.timeline_required ? <span className="text-[#ff5a00] ml-1">*</span> : null}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {(Array.isArray(objOptions.timelines) ? objOptions.timelines : []).map((tl, i) => (
                          <span key={i} className="px-3 py-1 rounded-full border border-[var(--line)] bg-[var(--card)] text-[12px]">
                            {tl}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {draft.input_type === 'contact_group' && (
                <div className="flex flex-col gap-2">
                  {contactFields.filter((f) => f.enabled !== false).map((f, i) => (
                    <div key={i} className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-3.5 py-2 flex items-center justify-between text-[12.5px]">
                      <span>{f.label} {f.required ? <strong className="text-[#ff5a00]">*</strong> : <span className="text-[var(--dim)]">(Optional)</span>}</span>
                      <span className="font-mono text-[10.5px] text-[var(--dim)]">{f.type}</span>
                    </div>
                  ))}
                </div>
              )}

              {draft.input_type === 'file_upload' && (
                <div className="flex flex-col gap-3">
                  {objOptions.upload_enabled !== false && (
                    <div className="rounded-2xl border-2 border-dashed border-[#ff5a00]/40 bg-[#ff5a00]/[0.04] p-4 flex items-center justify-center gap-2 text-[13px] text-[var(--muted)]">
                      <UploadCloud className="w-4 h-4 text-[#ff8a3d]" />
                      <span>
                        {objOptions.accepted || 'PDF, PNG, FIG'} up to {objOptions.maxSizeMB || 10} MB
                        {objOptions.upload_required ? ' *' : ''}
                      </span>
                    </div>
                  )}
                  {objOptions.url_enabled !== false && (
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-4 py-2.5 text-[12.5px] text-[var(--dim)]">
                      {objOptions.url_label || 'Reference URL'} {objOptions.url_required ? '*' : '(Optional)'}: {objOptions.placeholder || 'https://...'}
                    </div>
                  )}
                </div>
              )}

              {['text', 'email', 'phone', 'url', 'number', 'date'].includes(draft.input_type) && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-4 py-2.5 text-[13px] text-[var(--dim)] pl-0 sm:ml-13">
                  {objOptions.placeholder || `Enter ${draft.input_type}...`}
                </div>
              )}

              {draft.input_type === 'textarea' && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-4 py-3 h-20 text-[13px] text-[var(--dim)] sm:ml-13">
                  {objOptions.placeholder || 'Share your thoughts...'}
                </div>
              )}

              {draft.input_type === 'checkbox' && (
                <label className="inline-flex items-center gap-2.5 text-[13px] text-[var(--text)] sm:ml-13">
                  <input type="checkbox" readOnly className="w-4 h-4 accent-[#ff5a00]" />
                  <span>{objOptions.checkbox_label || draft.prompt}</span>
                </label>
              )}
            </WaterCard>
          </div>
        )}
      </div>
    </div>
  );
}

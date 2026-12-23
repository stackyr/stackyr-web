import React, { useEffect, useState } from 'react';
import { Plus, ArrowUp, ArrowDown, Trash2, Save, Sparkles, CheckCircle2, Loader2, GitBranch } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { DynamicIcon, ICON_OPTIONS } from '../../lib/icons';
import { WaterCard } from '../../components/WaterCard';

const INPUT_TYPES = [
  { value: 'cards', label: 'Selectable Cards' },
  { value: 'multi_chips', label: 'Multi-Select Feature Chips' },
  { value: 'budget_timeline', label: 'Budget Slider & Timeline Pills' },
  { value: 'file_upload', label: 'File Upload & Reference URL' },
  { value: 'contact_group', label: 'Contact Details (Name, Email, Phone)' },
  { value: 'text', label: 'Short Text Input' },
  { value: 'textarea', label: 'Long Textarea' },
  { value: 'select', label: 'Dropdown Select' },
];

export function AdminFormBuilder() {
  const { refreshConfig } = useSiteConfig();
  const notify = useToast();
  const [steps, setSteps] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadSteps = async (focusId) => {
    if (!supabase) return;
    const { data, error } = await supabase.from('form_steps').select('*').order('step_order', { ascending: true });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const list = data || [];
    setSteps(list);
    const chosen = list.find((s) => s.id === (focusId || selectedId)) || list[0] || null;
    if (chosen) {
      setSelectedId(chosen.id);
      setDraft({ ...chosen, options: chosen.options ?? [] });
    }
  };

  useEffect(() => {
    loadSteps();
  }, []);

  const selectStep = (step) => {
    setSelectedId(step.id);
    setToast('');
    setErrorMsg('');
    setDraft({ ...step, options: step.options ?? [] });
  };

  const handleAddStep = async () => {
    if (!supabase) return;
    const tid = notify.loading('Adding new form step...');
    const nextOrder = steps.length + 1;
    const key = `custom_step_${Date.now().toString().slice(-4)}`;
    const { data, error } = await supabase
      .from('form_steps')
      .insert({
        step_key: key,
        step_order: nextOrder,
        prompt: 'Tell us a little more about your project goals?',
        helper_text: 'Your answer helps our architects tailor your proposal.',
        input_type: 'textarea',
        options: [],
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
    setToast('Added new conversational step.');
    notify.update(tid, 'success', 'Added new conversational step.');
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
    if (!window.confirm(`Delete step "${step.step_key}"?`)) return;
    const tid = notify.loading(`Deleting "${step.step_key}"...`);
    const { error } = await supabase.from('form_steps').delete().eq('id', step.id);
    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    setToast(`Deleted step "${step.step_key}".`);
    notify.update(tid, 'success', `Deleted step "${step.step_key}".`);
    await loadSteps();
    await refreshConfig();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draft || !supabase) return;
    setSaving(true);
    setErrorMsg('');
    setToast('');
    const tid = notify.loading(`Saving step "${draft.step_key}"...`);
    try {
      const { error } = await supabase
        .from('form_steps')
        .update({
          step_key: draft.step_key.trim(),
          prompt: draft.prompt,
          helper_text: draft.helper_text,
          input_type: draft.input_type,
          options: draft.options,
          depends_on_key: draft.depends_on_key || '',
          depends_on_value: draft.depends_on_value || '',
          is_required: Boolean(draft.is_required),
          is_active: Boolean(draft.is_active),
        })
        .eq('id', draft.id);

      if (error) throw error;
      setToast(`Saved step "${draft.step_key}".`);
      notify.update(tid, 'success', `Saved step "${draft.step_key}".`);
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

  const isArrayOptions = ['cards', 'multi_chips', 'select'].includes(draft?.input_type);
  const optionsArray = Array.isArray(draft?.options) ? draft.options : [];

  const addOption = () => {
    setDraft((prev) => ({
      ...prev,
      options: [
        ...(Array.isArray(prev.options) ? prev.options : []),
        { value: `option_${Date.now().toString().slice(-3)}`, label: 'New Option', desc: '', icon: 'Sparkles', price: 0, cost: 0 },
      ],
    }));
  };

  const updateOption = (idx, field, val) => {
    setDraft((prev) => {
      const next = [...(Array.isArray(prev.options) ? prev.options : [])];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, options: next };
    });
  };

  const removeOption = (idx) => {
    setDraft((prev) => ({
      ...prev,
      options: (Array.isArray(prev.options) ? prev.options : []).filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Conversational <span className="text-liquid-gradient">Form Builder</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Customize every AI Order Studio prompt, option chip, conditional branch, and pricing modifier.
          </p>
        </div>

        <button type="button" onClick={handleAddStep} className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2.5 font-label text-label-md cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Add Chat Step</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 px-4 py-3 text-body-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-200 px-4 py-3 text-body-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 flex flex-col gap-2.5">
          {steps.map((step, idx) => (
            <WaterCard
              key={step.id}
              onClick={() => selectStep(step)}
              className={`cursor-pointer p-4 ${
                selectedId === step.id ? 'ring-2 ring-orange-500/70 border-orange-400/60' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="cut-badge btn-liquid w-6 h-6 font-mono text-label-sm flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-label-md truncate">{step.step_key}</span>
                    {step.depends_on_key && <GitBranch className="w-3.5 h-3.5 text-orange-500 shrink-0" />}
                    {!step.is_active && <span className="text-label-sm text-rose-500">Off</span>}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant truncate mt-1">
                    {step.prompt}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} className="cut-badge btn-glass p-1.5 disabled:opacity-30 cursor-pointer" aria-label="Move up">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={idx === steps.length - 1} onClick={() => handleMove(idx, 1)} className="cut-badge btn-glass p-1.5 disabled:opacity-30 cursor-pointer" aria-label="Move down">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(step)} className="cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer" aria-label="Delete step">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </WaterCard>
          ))}
        </div>

        {draft && (
          <div className="xl:col-span-8 flex flex-col gap-6">
            <WaterCard as="form" onSubmit={handleSave} variant="lg" interactive={false} className="p-6 gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Step Key (Unique ID)</span>
                  <input type="text" required value={draft.step_key} onChange={(e) => setDraft({ ...draft, step_key: e.target.value })} className="glass-input px-4 py-2.5 font-mono text-body-sm" />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Input Type</span>
                  <select
                    value={draft.input_type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      let nextOptions = draft.options;
                      if (['cards', 'multi_chips', 'select'].includes(nextType) && !Array.isArray(nextOptions)) {
                        nextOptions = [];
                      }
                      setDraft({ ...draft, input_type: nextType, options: nextOptions });
                    }}
                    className="glass-input px-4 py-2.5"
                  >
                    {INPUT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">AI Assistant Prompt</span>
                <input type="text" required value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} className="glass-input px-4 py-2.5" />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Helper Subtext</span>
                <input type="text" value={draft.helper_text} onChange={(e) => setDraft({ ...draft, helper_text: e.target.value })} className="glass-input px-4 py-2.5" />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[22px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Show Only When Step Key Equals</span>
                  <select value={draft.depends_on_key || ''} onChange={(e) => setDraft({ ...draft, depends_on_key: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm">
                    <option value="">Always show (No condition)</option>
                    {steps.filter((s) => s.id !== draft.id).map((s) => (
                      <option key={s.id} value={s.step_key}>{s.step_key}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Expected Answer Value</span>
                  <input type="text" value={draft.depends_on_value || ''} onChange={(e) => setDraft({ ...draft, depends_on_value: e.target.value })} placeholder="e.g. web-app-saas" className="glass-input px-3.5 py-2 font-mono text-body-sm" />
                </label>
              </div>

              {isArrayOptions && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md">Options / Chips</span>
                    <button type="button" onClick={addOption} className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 text-orange-600 dark:text-orange-300 font-label text-label-sm cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {optionsArray.map((opt, idx) => (
                      <div key={idx} className="p-3.5 rounded-[20px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                        <input type="text" placeholder="Label" value={opt.label || ''} onChange={(e) => updateOption(idx, 'label', e.target.value)} className="glass-input sm:col-span-3 px-3 py-1.5 text-body-sm" />
                        <input type="text" placeholder="Value key" value={opt.value || ''} onChange={(e) => updateOption(idx, 'value', e.target.value)} className="glass-input sm:col-span-3 px-3 py-1.5 font-mono text-body-sm" />
                        <input type="text" placeholder="Short desc" value={opt.desc || ''} onChange={(e) => updateOption(idx, 'desc', e.target.value)} className="glass-input sm:col-span-3 px-3 py-1.5 text-body-sm" />
                        <select value={opt.icon || 'Sparkles'} onChange={(e) => updateOption(idx, 'icon', e.target.value)} className="glass-input sm:col-span-1 px-2 py-1.5 text-body-sm">
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>{ic}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          placeholder="$"
                          value={draft.input_type === 'multi_chips' ? (opt.cost ?? 0) : (opt.price ?? 0)}
                          onChange={(e) => updateOption(idx, draft.input_type === 'multi_chips' ? 'cost' : 'price', Number(e.target.value) || 0)}
                          className="glass-input sm:col-span-1 px-2 py-1.5 font-mono text-body-sm"
                        />
                        <button type="button" onClick={() => removeOption(idx)} className="sm:col-span-1 cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 justify-self-end cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="sticky bottom-3 z-30 -mx-2 sm:-mx-3 px-4 py-3 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={draft.is_required} onChange={(e) => setDraft({ ...draft, is_required: e.target.checked })} className="w-4 h-4 rounded accent-orange-500" />
                    <span className="font-label text-label-md">Required</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} className="w-4 h-4 rounded accent-orange-500" />
                    <span className="font-label text-label-md">Active</span>
                  </label>
                </div>

                <button type="submit" disabled={saving} className="cut-btn btn-liquid w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 font-label text-label-md cursor-pointer disabled:opacity-60">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Saving...' : 'Save Step'}</span>
                </button>
              </div>
            </WaterCard>

            <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
              <span className="font-label text-label-sm uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Live Chat-Bubble Preview
              </span>
              <div className="flex items-start gap-3.5">
                <div className="cut-badge btn-liquid w-10 h-10 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="rounded-[24px] rounded-tl-md bg-white/85 dark:bg-white/[0.08] border border-white dark:border-white/10 px-5 py-4 max-w-xl">
                  <p className="font-headline text-title-md text-light-on-surface dark:text-white">{draft.prompt}</p>
                  {draft.helper_text && (
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">{draft.helper_text}</p>
                  )}
                </div>
              </div>

              {isArrayOptions && (
                <div className="flex flex-wrap gap-2.5 pl-14">
                  {optionsArray.map((opt, idx) => (
                    <div key={idx} className="cut-badge btn-glass inline-flex items-center gap-2 px-4 py-2 font-label text-label-sm">
                      <DynamicIcon name={opt.icon} className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                      <span>{opt.label || opt.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </WaterCard>
          </div>
        )}
      </div>
    </div>
  );
}

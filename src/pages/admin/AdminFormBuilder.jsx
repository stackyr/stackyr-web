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
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { DynamicIcon, ICON_OPTIONS } from '../../lib/icons';
import { WaterCard } from '../../components/WaterCard';

const INPUT_TYPES = [
  { value: 'cards', label: 'Selectable Cards', desc: 'Visual grid cards with icons & pricing' },
  { value: 'multi_chips', label: 'Multi-Select Chips', desc: 'Feature toggles with additive cost' },
  { value: 'budget_timeline', label: 'Budget Slider & Timeline', desc: 'Custom min/max range & timeline pills' },
  { value: 'file_upload', label: 'File Upload & URL', desc: 'Drag-and-drop files + reference URL' },
  { value: 'contact_group', label: 'Contact Details Block', desc: 'Name, locked email, phone & notes' },
  { value: 'text', label: 'Short Text Input', desc: 'Single-line answer field' },
  { value: 'textarea', label: 'Long Textarea', desc: 'Multi-line project description' },
  { value: 'select', label: 'Dropdown Select', desc: 'Compact dropdown option list' },
];

const DEFAULT_BUDGET_OPTS = {
  minBudget: 1500,
  maxBudget: 15000,
  stepBudget: 500,
  defaultBudget: 3500,
  timelines: ['ASAP (1–2 Weeks)', '2–4 Weeks', '1–2 Months', 'Flexible'],
};

const DEFAULT_UPLOAD_OPTS = {
  placeholder: 'https://your-reference.com',
  maxSizeMB: 10,
  accepted: 'PDF, PNG, JPG, FIG, or DOCX',
};

function defaultOptionsForType(type) {
  if (type === 'cards') {
    return [
      { value: 'option_1', label: 'Option 1', desc: 'Describe this choice...', icon: 'Globe', price: 1500, fullWidth: false },
      { value: 'option_2', label: 'Option 2', desc: 'Describe this choice...', icon: 'Sparkles', price: 2500, fullWidth: false },
    ];
  }
  if (type === 'multi_chips') {
    return [
      { value: 'Feature A', label: 'Feature A', icon: 'Zap', cost: 300 },
      { value: 'Feature B', label: 'Feature B', icon: 'ShieldCheck', cost: 500 },
    ];
  }
  if (type === 'select') {
    return [
      { value: 'choice_1', label: 'Choice 1' },
      { value: 'choice_2', label: 'Choice 2' },
    ];
  }
  if (type === 'budget_timeline') return { ...DEFAULT_BUDGET_OPTS };
  if (type === 'file_upload') return { ...DEFAULT_UPLOAD_OPTS };
  if (type === 'text' || type === 'textarea') return { placeholder: 'Type your answer...' };
  return {};
}

export function AdminFormBuilder() {
  const { refreshConfig } = useSiteConfig();
  const notify = useToast();
  const [steps, setSteps] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [newTimelineText, setNewTimelineText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const normalizeDraft = (step) => {
    if (!step) return null;
    const type = step.input_type || 'text';
    let opts = step.options;
    if (['cards', 'multi_chips', 'select'].includes(type)) {
      opts = Array.isArray(opts) ? opts : [];
    } else if (type === 'budget_timeline') {
      opts = {
        ...DEFAULT_BUDGET_OPTS,
        ...(opts && !Array.isArray(opts) ? opts : {}),
        timelines: Array.isArray(opts?.timelines) ? opts.timelines : [...DEFAULT_BUDGET_OPTS.timelines],
      };
    } else if (type === 'file_upload') {
      opts = { ...DEFAULT_UPLOAD_OPTS, ...(opts && !Array.isArray(opts) ? opts : {}) };
    } else {
      opts = opts && !Array.isArray(opts) ? opts : { placeholder: '' };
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
      budget_timeline: 'What is your target budget and launch timeline?',
      file_upload: 'Have any reference files or links to share?',
      contact_group: 'Where should we send your quote & updates?',
      text: 'What is your project or brand name?',
      textarea: 'Tell us more about your project goals:',
      select: 'Pick an option from the dropdown:',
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

  const isArrayOptions = ['cards', 'multi_chips', 'select'].includes(draft?.input_type);
  const optionsArray = Array.isArray(draft?.options) ? draft.options : [];
  const objOptions = !Array.isArray(draft?.options) && draft?.options ? draft.options : {};

  // Options CRUD + Reorder
  const addOption = () => {
    const suffix = Date.now().toString().slice(-3);
    const nextItem =
      draft?.input_type === 'select'
        ? { value: `choice_${suffix}`, label: 'New Option' }
        : draft?.input_type === 'multi_chips'
          ? { value: `Feature ${suffix}`, label: 'New Feature', icon: 'Sparkles', cost: 250 }
          : { value: `option_${suffix}`, label: 'New Card Option', desc: 'Short description...', icon: 'Sparkles', price: 0, fullWidth: false };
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

  // Timeline helpers for budget_timeline
  const addTimeline = () => {
    const clean = newTimelineText.trim();
    if (!clean) return;
    const current = Array.isArray(objOptions.timelines) ? objOptions.timelines : [];
    if (current.includes(clean)) return;
    setDraft((prev) => ({
      ...prev,
      options: { ...objOptions, timelines: [...current, clean] },
    }));
    setNewTimelineText('');
  };

  const removeTimeline = (idx) => {
    const current = Array.isArray(objOptions.timelines) ? objOptions.timelines : [];
    setDraft((prev) => ({
      ...prev,
      options: { ...objOptions, timelines: current.filter((_, i) => i !== idx) },
    }));
  };

  // Conditional branch value suggestions from parent step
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
            Add, reorder, duplicate, or rebuild every AI Order Studio question, option, slider, and condition from scratch.
          </p>
        </div>

        <div className="relative">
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
              <div className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-2xl p-2 flex flex-col gap-1">
                <p className="px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--dim)]">
                  Choose Step Input Type
                </p>
                {INPUT_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => handleAddStep(t.value)}
                    className="text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-elev)] cursor-pointer transition-colors"
                  >
                    <p className="text-[13.5px] font-semibold text-[var(--text)]">{t.label}</p>
                    <p className="text-[11px] text-[var(--muted)]">{t.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 text-[13.5px]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* LEFT: Step Queue */}
        <div className="xl:col-span-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
              Steps ({steps.length})
            </span>
          </div>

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
                          <GitBranch className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0" title={`Shows when ${step.depends_on_key}=${step.depends_on_value}`} />
                        )}
                        {!step.is_active && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 text-[10px] font-semibold">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[var(--muted)] truncate mt-1.5">
                        {step.prompt}
                      </p>
                      <span className="inline-block font-mono text-[10px] uppercase tracking-wider text-[var(--dim)] mt-1">
                        {step.input_type.replace('_', ' ')}
                        {step.is_required ? ' · Required' : ''}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer hover:border-[#ff5a00]/50"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === steps.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer hover:border-[#ff5a00]/50"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicateStep(step)}
                          className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] inline-flex items-center justify-center cursor-pointer hover:border-[#ff5a00]/50 text-[var(--muted)] hover:text-[#ff8a3d]"
                          aria-label="Duplicate step"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(step)}
                          className="w-7 h-7 rounded-full border border-rose-500/25 bg-rose-500/10 inline-flex items-center justify-center cursor-pointer text-rose-400 hover:bg-rose-500/20"
                          aria-label="Delete step"
                        >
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

        {/* RIGHT: Full From-Scratch Editor + Live Preview */}
        {draft && (
          <div className="xl:col-span-8 flex flex-col gap-5">
            <WaterCard as="form" onSubmit={handleSave} variant="lg" interactive={false} className="p-5 sm:p-6 gap-5">
              {/* Step Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Step Key (Unique ID)</span>
                  <input
                    type="text"
                    required
                    value={draft.step_key}
                    onChange={(e) => setDraft({ ...draft, step_key: e.target.value })}
                    placeholder="e.g. project_type"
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
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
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
                  placeholder="Ask your client anything..."
                  className="glass-input px-4 py-2.5 text-[15px]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm">Helper Subtext (Optional)</span>
                <input
                  type="text"
                  value={draft.helper_text || ''}
                  onChange={(e) => setDraft({ ...draft, helper_text: e.target.value })}
                  placeholder="Short guidance shown under the question..."
                  className="glass-input px-4 py-2.5 text-[14px]"
                />
              </label>

              {/* Smart Conditional Logic */}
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
                      {steps
                        .filter((s) => s.id !== draft.id)
                        .map((s) => (
                          <option key={s.id} value={s.step_key}>
                            {s.step_key}
                          </option>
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

              {/* OPTIONS EDITOR: cards / multi_chips / select */}
              {isArrayOptions && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14.5px] text-[var(--text)]">
                      {draft.input_type === 'cards'
                        ? 'Selectable Cards'
                        : draft.input_type === 'multi_chips'
                          ? 'Feature Chips'
                          : 'Dropdown Options'}{' '}
                      ({optionsArray.length})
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
                      No options yet. Click <strong>Add Option</strong> to create your first choice.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {optionsArray.map((opt, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 font-mono text-[11.5px] text-[var(--muted)]">
                              <DynamicIcon name={opt.icon || 'Sparkles'} className="w-4 h-4 text-[#ff8a3d]" />
                              Option #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveOption(idx, -1)}
                                className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                aria-label="Move option up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === optionsArray.length - 1}
                                onClick={() => moveOption(idx, 1)}
                                className="w-7 h-7 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                aria-label="Move option down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeOption(idx)}
                                className="w-7 h-7 rounded-full bg-rose-500/10 border border-rose-500/25 inline-flex items-center justify-center text-rose-400 cursor-pointer hover:bg-rose-500/20"
                                aria-label="Delete option"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Display Label</span>
                              <input
                                type="text"
                                value={opt.label || ''}
                                onChange={(e) => updateOption(idx, 'label', e.target.value)}
                                placeholder="e.g. Business Website"
                                className="glass-input px-3 py-2 text-[13.5px]"
                              />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Saved Value Key</span>
                              <input
                                type="text"
                                value={opt.value || ''}
                                onChange={(e) => updateOption(idx, 'value', e.target.value)}
                                placeholder="e.g. business-website"
                                className="glass-input px-3 py-2 font-mono text-[13px]"
                              />
                            </label>
                          </div>

                          {draft.input_type === 'cards' && (
                            <label className="flex flex-col gap-1">
                              <span className="text-[11px] text-[var(--dim)]">Card Description</span>
                              <input
                                type="text"
                                value={opt.desc || ''}
                                onChange={(e) => updateOption(idx, 'desc', e.target.value)}
                                placeholder="Short subtitle shown under label..."
                                className="glass-input px-3 py-2 text-[13.5px]"
                              />
                            </label>
                          )}

                          {draft.input_type !== 'select' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-[var(--dim)]">Icon</span>
                                <select
                                  value={opt.icon || 'Sparkles'}
                                  onChange={(e) => updateOption(idx, 'icon', e.target.value)}
                                  className="glass-input px-3 py-2 text-[13px]"
                                >
                                  {ICON_OPTIONS.map((ic) => (
                                    <option key={ic} value={ic}>{ic}</option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] text-[var(--dim)]">
                                  {draft.input_type === 'multi_chips' ? 'Add-on Cost ($)' : 'Base Price ($)'}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  value={draft.input_type === 'multi_chips' ? (opt.cost ?? 0) : (opt.price ?? 0)}
                                  onChange={(e) =>
                                    updateOption(
                                      idx,
                                      draft.input_type === 'multi_chips' ? 'cost' : 'price',
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className="glass-input px-3 py-2 font-mono text-[13px]"
                                />
                              </label>

                              {draft.input_type === 'cards' && (
                                <label className="inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-[var(--line)] bg-[var(--card)] cursor-pointer text-[12.5px]">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(opt.fullWidth)}
                                    onChange={(e) => updateOption(idx, 'fullWidth', e.target.checked)}
                                    className="w-4 h-4 accent-[#ff5a00]"
                                  />
                                  <span>Full-Width Card</span>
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

              {/* BUDGET SLIDER & TIMELINE EDITOR */}
              {draft.input_type === 'budget_timeline' && (
                <div className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-4">
                  <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--text)]">
                    <SlidersHorizontal className="w-4 h-4 text-[#ff8a3d]" />
                    <span>Budget Slider Settings</span>
                  </div>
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
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              options: { ...objOptions, [f.key]: Number(e.target.value) || 0 },
                            }))
                          }
                          className="glass-input px-3 py-2 font-mono text-[13px]"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-[var(--line)]">
                    <span className="text-[12.5px] font-semibold text-[var(--text)]">
                      Timeline Pill Options
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(objOptions.timelines) ? objOptions.timelines : []).map((tl, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff5a00]/12 border border-[#ff5a00]/30 text-[12.5px] text-[var(--text)]"
                        >
                          <span>{tl}</span>
                          <button
                            type="button"
                            onClick={() => removeTimeline(i)}
                            className="text-[var(--muted)] hover:text-rose-400 cursor-pointer"
                            aria-label={`Remove ${tl}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newTimelineText}
                        onChange={(e) => setNewTimelineText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTimeline();
                          }
                        }}
                        placeholder="Add timeline e.g. 3–6 Months"
                        className="glass-input flex-1 px-3 py-2 text-[13px]"
                      />
                      <button
                        type="button"
                        onClick={addTimeline}
                        className="p-btn px-4 py-2 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* FILE UPLOAD EDITOR */}
              {draft.input_type === 'file_upload' && (
                <div className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Accepted Formats Label</span>
                    <input
                      type="text"
                      value={objOptions.accepted || ''}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, options: { ...objOptions, accepted: e.target.value } }))
                      }
                      placeholder="PDF, PNG, FIG, DOCX"
                      className="glass-input px-3 py-2 text-[13px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">Max File Size (MB)</span>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={objOptions.maxSizeMB ?? 10}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          options: { ...objOptions, maxSizeMB: Number(e.target.value) || 10 },
                        }))
                      }
                      className="glass-input px-3 py-2 font-mono text-[13px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--dim)]">URL Placeholder</span>
                    <input
                      type="text"
                      value={objOptions.placeholder || ''}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, options: { ...objOptions, placeholder: e.target.value } }))
                      }
                      placeholder="https://linear.app"
                      className="glass-input px-3 py-2 text-[13px]"
                    />
                  </label>
                </div>
              )}

              {/* PLACEHOLDER EDITOR for text / textarea */}
              {(draft.input_type === 'text' || draft.input_type === 'textarea') && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Input Placeholder Text</span>
                  <input
                    type="text"
                    value={objOptions.placeholder || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, options: { ...objOptions, placeholder: e.target.value } }))
                    }
                    placeholder="e.g. Type your answer here..."
                    className="glass-input px-4 py-2.5 text-[14px]"
                  />
                </label>
              )}

              {/* Sticky Bottom Save Bar */}
              <div className="sticky bottom-3 z-30 -mx-2 sm:-mx-3 px-4 py-3 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.is_required)}
                      onChange={(e) => setDraft({ ...draft, is_required: e.target.checked })}
                      className="w-4 h-4 rounded accent-[#ff5a00]"
                    />
                    <span className="font-label text-label-md">Required</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.is_active)}
                      onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                      className="w-4 h-4 rounded accent-[#ff5a00]"
                    />
                    <span className="font-label text-label-md">Active</span>
                  </label>
                </div>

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
                  <p className="font-semibold text-[15.5px] text-[var(--text)]">{draft.prompt}</p>
                  {draft.helper_text && (
                    <p className="text-[12.5px] text-[var(--muted)] mt-1">{draft.helper_text}</p>
                  )}
                </div>
              </div>

              {draft.input_type === 'cards' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-0 sm:pl-13">
                  {optionsArray.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-3 flex items-start gap-3 ${opt.fullWidth ? 'sm:col-span-2' : ''}`}
                    >
                      <DynamicIcon name={opt.icon} className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[13.5px] text-[var(--text)] truncate">{opt.label}</span>
                          {opt.price > 0 && <span className="font-mono text-[11.5px] text-[#ff8a3d]">${Number(opt.price).toLocaleString()}</span>}
                        </div>
                        {opt.desc && <p className="text-[11.5px] text-[var(--muted)] truncate">{opt.desc}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {draft.input_type === 'multi_chips' && (
                <div className="flex flex-wrap gap-2 pl-0 sm:pl-13">
                  {optionsArray.map((opt, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12px]">
                      <DynamicIcon name={opt.icon} className="w-3.5 h-3.5 text-[#ff8a3d]" />
                      <span>{opt.label}</span>
                      {opt.cost > 0 && <span className="font-mono text-[10.5px] text-[var(--muted)]">+${opt.cost}</span>}
                    </span>
                  ))}
                </div>
              )}

              {draft.input_type === 'budget_timeline' && (
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3">
                  <div className="flex justify-between font-mono text-[12.5px] text-[var(--muted)]">
                    <span>${Number(objOptions.minBudget ?? 1500).toLocaleString()}</span>
                    <span className="text-[#ff8a3d] font-bold">Default: ${Number(objOptions.defaultBudget ?? 3500).toLocaleString()}</span>
                    <span>${Number(objOptions.maxBudget ?? 15000).toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(Array.isArray(objOptions.timelines) ? objOptions.timelines : []).map((tl, i) => (
                      <span key={i} className="px-3 py-1 rounded-full border border-[var(--line)] bg-[var(--card)] text-[12px]">
                        {tl}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {draft.input_type === 'file_upload' && (
                <div className="rounded-2xl border-2 border-dashed border-[#ff5a00]/40 bg-[#ff5a00]/[0.04] p-4 flex items-center justify-center gap-2 text-[13px] text-[var(--muted)]">
                  <UploadCloud className="w-4 h-4 text-[#ff8a3d]" />
                  <span>{objOptions.accepted || 'PDF, PNG, FIG'} up to {objOptions.maxSizeMB || 10} MB</span>
                </div>
              )}

              {(draft.input_type === 'text' || draft.input_type === 'textarea') && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] px-4 py-2.5 text-[13px] text-[var(--dim)]">
                  {objOptions.placeholder || 'Type your answer...'}
                </div>
              )}
            </WaterCard>
          </div>
        )}
      </div>
    </div>
  );
}

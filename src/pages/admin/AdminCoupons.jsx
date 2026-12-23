import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Tag,
  Plus,
  RefreshCw,
  Loader2,
  X,
  Copy,
  Check,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Megaphone,
  Sparkles,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';

const EMPTY_FORM = {
  id: null,
  code: '',
  title: '',
  description: '',
  discount_type: 'percent',
  discount_value: 10,
  min_order_amount: 0,
  max_discount: '',
  visibility: 'public',
  show_in_banner: false,
  show_in_popup: false,
  max_uses: '',
  expires_at: '',
  is_active: true,
};

const QUICK_PRESETS = [
  {
    label: 'Welcome Popup (15% Off)',
    data: {
      code: 'WELCOME15',
      title: 'Welcome Offer',
      description: 'First-time visitor discount! Apply this code on your project brief.',
      discount_type: 'percent',
      discount_value: 15,
      min_order_amount: 1000,
      max_discount: 750,
      visibility: 'public',
      show_in_banner: false,
      show_in_popup: true,
      max_uses: '',
      expires_at: '',
      is_active: true,
    },
  },
  {
    label: 'Banner Promo ($300 Off)',
    data: {
      code: 'LAUNCH300',
      title: 'Launch Week Deal',
      description: 'Flat $300 off any new website, store, or app build.',
      discount_type: 'fixed',
      discount_value: 300,
      min_order_amount: 1500,
      max_discount: '',
      visibility: 'public',
      show_in_banner: true,
      show_in_popup: false,
      max_uses: 50,
      expires_at: '',
      is_active: true,
    },
  },
  {
    label: 'Secret VIP (25% Off)',
    data: {
      code: 'VIP25',
      title: 'VIP Client Exclusive',
      description: 'Private discount code — never shown publicly on site.',
      discount_type: 'percent',
      discount_value: 25,
      min_order_amount: 2000,
      max_discount: 1500,
      visibility: 'secret',
      show_in_banner: false,
      show_in_popup: false,
      max_uses: 10,
      expires_at: '',
      is_active: true,
    },
  },
];

function getCouponStatus(c) {
  if (!c.is_active) return { label: 'Paused', cls: 'bg-[var(--card-2)] text-[var(--muted)] border-[var(--line)]' };
  if (c.expires_at && new Date(c.expires_at).getTime() < Date.now()) {
    return { label: 'Expired', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
  }
  if (c.max_uses !== null && c.max_uses !== undefined && Number(c.used_count) >= Number(c.max_uses)) {
    return { label: 'Maxed', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
  }
  return { label: 'Live', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
}

export function AdminCoupons() {
  const { refreshConfig } = useSiteConfig();
  const notify = useToast();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('All'); // All | Public | Secret | Popup

  const loadCoupons = async (showToast = false) => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setErrorMsg('');
    const tid = showToast ? notify.loading('Refreshing coupons...') : null;
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setCoupons(data || []);
      if (tid) notify.update(tid, 'success', `Loaded ${(data || []).length} coupons.`);
    } catch (err) {
      const msg =
        err?.message?.includes('relation "public.coupons"') || err?.code === '42P01'
          ? 'Coupons table not found yet. Run the SQL migration from your setup guide first.'
          : err?.message || 'Failed to load coupons.';
      setErrorMsg(msg);
      if (tid) notify.update(tid, 'error', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = (preset = null) => {
    if (preset) {
      setForm({ ...EMPTY_FORM, ...preset.data });
    } else {
      setForm({ ...EMPTY_FORM });
    }
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setForm({
      id: c.id,
      code: c.code || '',
      title: c.title || '',
      description: c.description || '',
      discount_type: c.discount_type || 'percent',
      discount_value: Number(c.discount_value) || 10,
      min_order_amount: Number(c.min_order_amount) || 0,
      max_discount: c.max_discount !== null && c.max_discount !== undefined ? String(c.max_discount) : '',
      visibility: c.visibility || 'public',
      show_in_banner: Boolean(c.show_in_banner),
      show_in_popup: Boolean(c.show_in_popup),
      max_uses: c.max_uses !== null && c.max_uses !== undefined ? String(c.max_uses) : '',
      expires_at: c.expires_at
        ? new Date(new Date(c.expires_at).getTime() - new Date(c.expires_at).getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)
        : '',
      is_active: c.is_active !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanCode = form.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3) {
      notify.error('Coupon code must be at least 3 letters/numbers (e.g. SAVE15).');
      return;
    }
    const val = Number(form.discount_value);
    if (!val || val <= 0 || (form.discount_type === 'percent' && val > 100)) {
      notify.error(
        form.discount_type === 'percent'
          ? 'Percent discount must be between 1 and 100.'
          : 'Discount value must be greater than 0.'
      );
      return;
    }

    setSaving(true);
    const tid = notify.loading(form.id ? 'Updating coupon...' : 'Creating coupon...');
    try {
      const payload = {
        code: cleanCode,
        title: form.title.trim(),
        description: form.description.trim(),
        discount_type: form.discount_type,
        discount_value: val,
        min_order_amount: Math.max(0, Number(form.min_order_amount) || 0),
        max_discount: form.max_discount !== '' ? Math.max(0, Number(form.max_discount)) : null,
        visibility: form.visibility,
        // Secret coupons can never accidentally appear in public banner or welcome popup
        show_in_banner: form.visibility === 'public' ? Boolean(form.show_in_banner) : false,
        show_in_popup: form.visibility === 'public' ? Boolean(form.show_in_popup) : false,
        max_uses: form.max_uses !== '' ? Math.max(1, parseInt(form.max_uses, 10)) : null,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        is_active: Boolean(form.is_active),
        updated_at: new Date().toISOString(),
      };

      const res = form.id
        ? await supabase.from('coupons').update(payload).eq('id', form.id)
        : await supabase.from('coupons').insert(payload);

      if (res.error) throw res.error;

      setModalOpen(false);
      await Promise.all([loadCoupons(false), refreshConfig()]);
      notify.update(tid, 'success', form.id ? `Coupon ${cleanCode} updated.` : `Coupon ${cleanCode} created!`);
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Failed to save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c) => {
    if (!supabase) return;
    const tid = notify.loading(c.is_active ? `Pausing ${c.code}...` : `Activating ${c.code}...`);
    const { error } = await supabase
      .from('coupons')
      .update({ is_active: !c.is_active, updated_at: new Date().toISOString() })
      .eq('id', c.id);
    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    setCoupons((prev) => prev.map((row) => (row.id === c.id ? { ...row, is_active: !c.is_active } : row)));
    await refreshConfig();
    notify.update(tid, 'success', `${c.code} ${!c.is_active ? 'activated' : 'paused'}.`);
  };

  const handleDelete = async (c) => {
    if (!supabase) return;
    if (!window.confirm(`Delete coupon "${c.code}" permanently?`)) return;
    const tid = notify.loading(`Deleting ${c.code}...`);
    const { error } = await supabase.from('coupons').delete().eq('id', c.id);
    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    setCoupons((prev) => prev.filter((row) => row.id !== c.id));
    await refreshConfig();
    notify.update(tid, 'success', `Deleted ${c.code}.`);
  };

  const handleCopy = async (c) => {
    try {
      await navigator.clipboard.writeText(c.code);
      setCopiedId(c.id);
      notify.success(`Copied ${c.code}`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      notify.info(`Code: ${c.code}`);
    }
  };

  const filtered = useMemo(() => {
    return coupons.filter((c) => {
      if (filter === 'Public') return c.visibility === 'public';
      if (filter === 'Secret') return c.visibility === 'secret';
      if (filter === 'Popup') return c.show_in_popup;
      return true;
    });
  }, [coupons, filter]);

  const stats = useMemo(
    () => ({
      total: coupons.length,
      pub: coupons.filter((c) => c.visibility === 'public').length,
      sec: coupons.filter((c) => c.visibility === 'secret').length,
      uses: coupons.reduce((sum, c) => sum + (Number(c.used_count) || 0), 0),
    }),
    [coupons]
  );

  return (
    <div className="flex flex-col gap-5 sm:gap-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[30px] sm:text-[36px] leading-tight text-[var(--text)]">
            Coupons &amp; <span className="text-[#ff5a00]">Offers</span>
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-1">
            Create public promos (banner, checkout chips, first-time popup) or private secret VIP codes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadCoupons(true)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[var(--line)] bg-[var(--card)] text-[13.5px] font-medium text-[var(--text)] hover:border-[var(--line-hover)] cursor-pointer flex-1 sm:flex-none"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => openCreate()}
            className="p-btn p-btn-primary px-5 py-2.5 flex-1 sm:flex-none"
          >
            <Plus className="w-4 h-4" />
            <span>New Coupon</span>
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--dim)] mr-1">
          Quick Create:
        </span>
        {QUICK_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => openCreate(p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] text-[12.5px] font-medium text-[var(--text)] hover:border-[#ff5a00]/60 hover:text-[#ff8a3d] cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ff5a00]" />
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Codes', value: stats.total, color: 'text-[var(--text)]' },
          { label: 'Public Offers', value: stats.pub, color: 'text-emerald-400' },
          { label: 'Secret VIP', value: stats.sec, color: 'text-[#ff8a3d]' },
          { label: 'Total Uses', value: stats.uses, color: 'text-[var(--text)]' },
        ].map((k) => (
          <WaterCard key={k.label} interactive={false} className="p-4">
            <p className="text-[12px] text-[var(--muted)]">{k.label}</p>
            <p className={`font-serif text-[28px] leading-none mt-1.5 tabular-nums ${k.color}`}>{k.value}</p>
          </WaterCard>
        ))}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {['All', 'Public', 'Secret', 'Popup'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              filter === f
                ? 'bg-[#ff5a00] border-[#ff5a00] text-[#140800] font-semibold'
                : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400">
          {errorMsg}
        </div>
      )}

      {/* Coupons List */}
      {loading ? (
        <WaterCard interactive={false} className="p-14 items-center justify-center gap-3 text-[var(--muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-[#ff5a00]" />
          <span>Loading coupons...</span>
        </WaterCard>
      ) : filtered.length === 0 ? (
        <WaterCard interactive={false} className="p-12 items-center justify-center text-center gap-3">
          <Tag className="w-8 h-8 text-[var(--dim)]" />
          <p className="font-semibold text-[var(--text)]">No coupons yet</p>
          <p className="text-[13.5px] text-[var(--muted)] max-w-sm">
            Create a public promo banner, a first-time welcome popup discount, or a private secret VIP code.
          </p>
          <button type="button" onClick={() => openCreate(QUICK_PRESETS[0])} className="p-btn p-btn-primary px-5 py-2.5">
            <Plus className="w-4 h-4" />
            <span>Create First Coupon</span>
          </button>
        </WaterCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => {
            const st = getCouponStatus(c);
            const discountText =
              c.discount_type === 'percent'
                ? `${Number(c.discount_value)}% OFF`
                : `$${Number(c.discount_value).toLocaleString()} OFF`;
            return (
              <WaterCard key={c.id} interactive={false} className="p-5 gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(c)}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-[15px] px-3 py-1 rounded-full bg-[var(--bg-elev)] border border-dashed border-[#ff5a00]/60 text-[var(--text)] hover:bg-[#ff5a00]/10 cursor-pointer"
                      >
                        <span>{c.code}</span>
                        {copiedId === c.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#ff8a3d]" />
                        )}
                      </button>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[16px] text-[var(--text)] mt-2 truncate">
                      {c.title || 'Discount Offer'}
                    </h3>
                    {c.description && (
                      <p className="text-[13px] text-[var(--muted)] mt-0.5 line-clamp-2">{c.description}</p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-serif text-[26px] leading-none text-[#ff5a00]">{discountText}</p>
                    <p className="font-mono text-[11px] text-[var(--dim)] mt-1">
                      Used {c.used_count || 0}{c.max_uses ? ` / ${c.max_uses}` : ''}
                    </p>
                  </div>
                </div>

                {/* Visibility & Placement Badges */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                      c.visibility === 'secret'
                        ? 'bg-violet-500/15 border-violet-500/30 text-violet-300'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                    }`}
                  >
                    {c.visibility === 'secret' ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {c.visibility === 'secret' ? 'Secret (Hidden)' : 'Public'}
                  </span>

                  {c.show_in_banner && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ff5a00]/15 border border-[#ff5a00]/30 text-[#ff8a3d]">
                      <Megaphone className="w-3 h-3" />
                      Top Banner
                    </span>
                  )}

                  {c.show_in_popup && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                      <Sparkles className="w-3 h-3" />
                      Welcome Popup
                    </span>
                  )}

                  {c.min_order_amount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[var(--card-2)] border border-[var(--line)] text-[var(--muted)]">
                      Min ${Number(c.min_order_amount).toLocaleString()}
                    </span>
                  )}

                  {c.expires_at && (
                    <span className="px-2.5 py-1 rounded-full bg-[var(--card-2)] border border-[var(--line)] text-[var(--muted)]">
                      Exp {new Date(c.expires_at).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--line)]/70">
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[12.5px] font-medium text-[var(--text)] hover:border-[#ff5a00]/50 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(c)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[12.5px] font-medium text-[var(--text)] hover:border-[var(--line-hover)] cursor-pointer"
                  >
                    <span>{c.is_active ? 'Pause' : 'Activate'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    aria-label={`Delete ${c.code}`}
                    className="ml-auto inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </WaterCard>
            );
          })}
        </div>
      )}

      {/* Create / Edit Coupon Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSave}
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-xl max-h-[90dvh] rounded-[26px] bg-[var(--card)] border border-[var(--line)] overflow-hidden flex flex-col shadow-[0_32px_80px_-24px_rgba(0,0,0,0.75)]"
            >
              {/* Pinned Modal Header */}
              <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[var(--line)] bg-[var(--card)]">
                <h2 className="font-serif text-[24px] text-[var(--text)]">
                  {form.id ? `Edit ${form.code}` : 'Create Coupon'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card-2)] inline-flex items-center justify-center cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body (contained cleanly inside header & footer) */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-4">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Coupon Code *</span>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SAVE15"
                    className="glass-input px-3.5 py-2.5 font-mono uppercase tracking-wider"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Display Title</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Welcome Offer"
                    className="glass-input px-3.5 py-2.5"
                  />
                </label>

                <label className="sm:col-span-2 flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Short Description</span>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="15% off your first website or SaaS project build."
                    className="glass-input px-3.5 py-2.5"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Discount Type</span>
                  <select
                    value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                    className="glass-input px-3.5 py-2.5"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">
                    Discount Value ({form.discount_type === 'percent' ? '%' : '$'}) *
                  </span>
                  <input
                    type="number"
                    required
                    min="1"
                    max={form.discount_type === 'percent' ? '100' : undefined}
                    step="0.01"
                    value={form.discount_value}
                    onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                    className="glass-input px-3.5 py-2.5 font-mono"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Minimum Order ($)</span>
                  <input
                    type="number"
                    min="0"
                    value={form.min_order_amount}
                    onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                    className="glass-input px-3.5 py-2.5 font-mono"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Max Discount Cap ($)</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={form.max_discount}
                    onChange={(e) => setForm({ ...form, max_discount: e.target.value })}
                    className="glass-input px-3.5 py-2.5 font-mono"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Max Uses (Total)</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={form.max_uses}
                    onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                    className="glass-input px-3.5 py-2.5 font-mono"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Expiry Date (Optional)</span>
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                    className="glass-input px-3.5 py-2.5"
                  />
                </label>
              </div>

              {/* Visibility: Public vs Secret */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3">
                <p className="font-label text-label-sm">Visibility</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { key: 'public', label: 'Public', desc: 'Shown on checkout & eligible for banner/popup', icon: Eye },
                    { key: 'secret', label: 'Secret', desc: 'Hidden! Works only if user enters exact code', icon: EyeOff },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = form.visibility === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            visibility: opt.key,
                            ...(opt.key === 'secret' ? { show_in_banner: false, show_in_popup: false } : {}),
                          })
                        }
                        className={`text-left rounded-xl p-3 border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#ff5a00]/12 border-[#ff5a00] text-[var(--text)]'
                            : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-[13px] text-[var(--text)]">
                          <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#ff5a00]' : ''}`} />
                          {opt.label}
                        </div>
                        <p className="text-[11px] text-[var(--muted)] mt-0.5 leading-snug">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {form.visibility === 'public' && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[var(--line)]">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[13px]">
                      <input
                        type="checkbox"
                        checked={form.show_in_banner}
                        onChange={(e) => setForm({ ...form, show_in_banner: e.target.checked })}
                        className="w-4 h-4 rounded accent-orange-500"
                      />
                      <span>Show in Top Banner</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[13px]">
                      <input
                        type="checkbox"
                        checked={form.show_in_popup}
                        onChange={(e) => setForm({ ...form, show_in_popup: e.target.checked })}
                        className="w-4 h-4 rounded accent-orange-500"
                      />
                      <span>Show in First-Time Popup</span>
                    </label>
                  </div>
                )}

                <label className="inline-flex items-center gap-2 cursor-pointer text-[13px]">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="w-4 h-4 rounded accent-orange-500"
                  />
                  <span>Active (ready to redeem)</span>
                </label>
              </div>
              </div>

              {/* Pinned Modal Footer */}
              <div className="shrink-0 grid grid-cols-2 gap-2.5 px-5 sm:px-6 py-4 border-t border-[var(--line)] bg-[var(--card)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-btn py-2.5"
                >
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="p-btn p-btn-primary py-2.5 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{form.id ? 'Update' : 'Create Coupon'}</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

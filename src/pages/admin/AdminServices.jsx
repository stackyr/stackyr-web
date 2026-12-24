import React, { useEffect, useState } from 'react';
import { Plus, ArrowUp, ArrowDown, Edit3, Trash2, Save, X, CheckCircle2, Loader2, Star, Wand2, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { DynamicIcon, ICON_OPTIONS } from '../../lib/icons';
import { PRO_WEB_SERVICES, DEFAULT_SERVICE_INR_MAP } from '../../lib/formDefaults';
import { WaterCard } from '../../components/WaterCard';

const EMPTY_SERVICE = {
  id: null,
  slug: '',
  title: '',
  category: 'websites',
  short_desc: '',
  full_desc: '',
  icon: 'Globe',
  base_price: 699,
  base_price_inr: 29999,
  timeline: '2–3 Weeks',
  features: [],
  is_featured: true,
  is_active: true,
  sort_order: 1,
};

export function AdminServices() {
  const { refreshConfig } = useSiteConfig();
  const notify = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [newFeature, setNewFeature] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingPreset, setLoadingPreset] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadServices = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) setErrorMsg(error.message);
    setServices(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= services.length) return;
    const current = services[index];
    const swap = services[targetIdx];
    const tid = notify.loading('Reordering services...');
    try {
      await Promise.all([
        supabase.from('services').update({ sort_order: targetIdx + 1 }).eq('id', current.id),
        supabase.from('services').update({ sort_order: index + 1 }).eq('id', swap.id),
      ]);
      await loadServices();
      await refreshConfig();
      notify.update(tid, 'success', 'Service order updated.');
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Failed to reorder services.');
    }
  };

  const toggleField = async (srv, field) => {
    const nextVal = !srv[field];
    const label = field === 'is_featured' ? 'Featured' : 'Active';
    const { error } = await supabase.from('services').update({ [field]: nextVal }).eq('id', srv.id);
    if (error) {
      notify.error(error.message || 'Failed to update service.');
      return;
    }
    notify.success(`"${srv.title}" marked as ${nextVal ? label : `not ${label}`}.`);
    await loadServices();
    await refreshConfig();
  };

  const handleDelete = async (srv) => {
    if (!window.confirm(`Delete "${srv.title}"?`)) return;
    const tid = notify.loading(`Deleting "${srv.title}"...`);
    const { error } = await supabase.from('services').delete().eq('id', srv.id);
    if (error) {
      notify.update(tid, 'error', error.message || 'Failed to delete service.');
      return;
    }
    setToast(`Deleted "${srv.title}".`);
    notify.update(tid, 'success', `Deleted "${srv.title}".`);
    await loadServices();
    await refreshConfig();
  };

  const startNew = () => {
    setEditing({ ...EMPTY_SERVICE, sort_order: services.length + 1 });
    setNewFeature('');
    setErrorMsg('');
  };

  const startEdit = (srv) => {
    setEditing({
      ...srv,
      base_price_inr:
        srv.base_price_inr !== undefined && srv.base_price_inr !== null && Number(srv.base_price_inr) > 0
          ? Number(srv.base_price_inr)
          : DEFAULT_SERVICE_INR_MAP[srv.slug] ?? Math.round((Number(srv.base_price) || 0) * 43),
      features: Array.isArray(srv.features) ? srv.features : [],
    });
    setNewFeature('');
    setErrorMsg('');
  };

  const handleLoadWebPackagesPreset = async () => {
    if (!supabase) return;
    const ok = window.confirm(
      'Install/update all 8 Web-Only Packages with separate India (INR ₹) and International (USD $) pricing and remove any old "mobile-app" service?'
    );
    if (!ok) return;

    setLoadingPreset(true);
    setErrorMsg('');
    const tid = notify.loading('Installing 8 web-only packages...');
    try {
      // Remove legacy native mobile app service if present
      await supabase.from('services').delete().eq('slug', 'mobile-app');

      let { error } = await supabase
        .from('services')
        .upsert(PRO_WEB_SERVICES, { onConflict: 'slug' });

      let usedFallback = false;
      if (error && /base_price_inr/i.test(error.message || '')) {
        const legacyRows = PRO_WEB_SERVICES.map(({ base_price_inr: _inr, ...rest }) => rest);
        const retry = await supabase
          .from('services')
          .upsert(legacyRows, { onConflict: 'slug' });
        error = retry.error;
        usedFallback = true;
      }
      if (error) throw error;

      await loadServices();
      await refreshConfig();
      if (usedFallback) {
        notify.update(
          tid,
          'info',
          '8 web packages saved! Run the 1-line base_price_inr SQL in Supabase to save custom INR overrides.'
        );
      } else {
        notify.update(tid, 'success', 'Loaded 8 Web-Only Packages with dual INR & USD pricing!');
      }
    } catch (err) {
      const msg = err?.message || 'Unable to load web packages.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setLoadingPreset(false);
    }
  };

  const addFeatureTag = () => {
    const trimmed = newFeature.trim();
    if (!trimmed || !editing) return;
    setEditing({ ...editing, features: [...editing.features, trimmed] });
    setNewFeature('');
  };

  const removeFeatureTag = (idx) => {
    setEditing({
      ...editing,
      features: editing.features.filter((_, i) => i !== idx),
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing || !supabase) return;
    setSaving(true);
    setErrorMsg('');
    const tid = notify.loading(editing.id ? 'Updating service...' : 'Creating service...');
    try {
      const slug =
        editing.slug.trim() ||
        editing.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const payload = {
        slug,
        title: editing.title.trim(),
        category: editing.category.trim() || 'websites',
        short_desc: editing.short_desc,
        full_desc: editing.full_desc,
        icon: editing.icon || 'Globe',
        base_price: Number(editing.base_price) || 0,
        base_price_inr: Number(editing.base_price_inr) || 0,
        timeline: editing.timeline,
        features: editing.features,
        is_featured: Boolean(editing.is_featured),
        is_active: Boolean(editing.is_active),
        sort_order: Number(editing.sort_order) || 1,
      };

      const writeService = async (data) => {
        if (editing.id) {
          return supabase.from('services').update(data).eq('id', editing.id);
        }
        return supabase.from('services').insert(data);
      };

      let { error } = await writeService(payload);
      let usedFallback = false;
      if (error && /base_price_inr/i.test(error.message || '')) {
        const { base_price_inr: _inr, ...legacyPayload } = payload;
        const retry = await writeService(legacyPayload);
        error = retry.error;
        usedFallback = true;
      }
      if (error) throw error;

      const msg = usedFallback
        ? `Saved "${payload.title}" (run ALTER TABLE services ADD COLUMN base_price_inr NUMERIC; in SQL to save custom INR).`
        : editing.id
          ? `Updated "${payload.title}".`
          : `Created "${payload.title}".`;
      setToast(msg);
      notify.update(tid, usedFallback ? 'info' : 'success', msg);

      setEditing(null);
      await loadServices();
      await refreshConfig();
    } catch (err) {
      const msg = err?.message || 'Failed to save service.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Services &amp; <span className="text-liquid-gradient">Packages</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage packages, base pricing, timelines, deliverables, and homepage featured cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loadingPreset}
            onClick={handleLoadWebPackagesPreset}
            className="p-btn px-4 py-2.5 text-[13px] disabled:opacity-60"
            title="Loads all 8 web-only packages with separate India INR and Global USD pricing"
          >
            {loadingPreset ? <Loader2 className="w-4 h-4 animate-spin text-[#ff5a00]" /> : <Wand2 className="w-4 h-4 text-[#ff5a00]" />}
            <span>{loadingPreset ? 'Loading...' : 'Load 8 Web Packages'}</span>
          </button>
          <button
            type="button"
            onClick={startNew}
            className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2.5 font-label text-label-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {/* Dual Pricing PPP Info Banner */}
      <div className="rounded-2xl border border-[#ff5a00]/25 bg-[#ff5a00]/[0.06] px-4 py-3 flex items-start gap-3 text-[12.5px] leading-relaxed text-[var(--muted)]">
        <Info className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[var(--text)]">Separate India (INR ₹) &amp; Global (USD $) Package Pricing:</strong>{' '}
          Set realistic domestic INR rates for Indian clients and moderately higher USD rates for international builds (covering FX fees &amp; global market value). Both prices stay in sync on Home, Services &amp; Order Studio.
        </p>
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

      {editing && (
        <WaterCard as="form" onSubmit={handleSave} variant="lg" interactive={false} className="p-6 gap-5 ring-1 ring-orange-400/50">
          <div className="flex items-center justify-between border-b border-zinc-300/50 dark:border-white/10 pb-3">
            <h2 className="font-headline text-title-lg">
              {editing.id ? `Edit: ${editing.title}` : 'Create New Service'}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="cut-badge btn-glass p-2 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Title</span>
              <input type="text" required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="glass-input px-4 py-2.5" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Slug (URL key)</span>
              <input type="text" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" className="glass-input px-4 py-2.5 font-mono text-body-sm" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Category</span>
              <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="glass-input px-4 py-2.5">
                <option value="websites">Websites</option>
                <option value="ecommerce">E-Commerce</option>
                <option value="webapps">Web Apps / SaaS</option>
                <option value="cms">CMS &amp; Portals</option>
                <option value="redesign">Redesign</option>
                <option value="design">UI/UX Design</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#ff8a3d]">India Base Price (INR ₹)</span>
              <input type="number" min="0" required value={editing.base_price_inr ?? ''} onChange={(e) => setEditing({ ...editing, base_price_inr: e.target.value })} placeholder="e.g. 29999" className="glass-input px-4 py-2.5 font-mono" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-emerald-400">Global Base Price (USD $)</span>
              <input type="number" min="0" required value={editing.base_price} onChange={(e) => setEditing({ ...editing, base_price: e.target.value })} placeholder="e.g. 699" className="glass-input px-4 py-2.5 font-mono" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Timeline</span>
              <input type="text" value={editing.timeline} onChange={(e) => setEditing({ ...editing, timeline: e.target.value })} placeholder="2–4 Weeks" className="glass-input px-4 py-2.5" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Icon</span>
              <div className="flex items-center gap-2">
                <div className="drop-orb w-10 h-10 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                  <DynamicIcon name={editing.icon} />
                </div>
                <select value={editing.icon} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} className="glass-input flex-1 px-4 py-2.5">
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Short Description</span>
            <input type="text" value={editing.short_desc} onChange={(e) => setEditing({ ...editing, short_desc: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Full Description</span>
            <textarea rows={3} value={editing.full_desc} onChange={(e) => setEditing({ ...editing, full_desc: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md">Deliverables / Features</span>
            <div className="flex flex-wrap gap-2">
              {editing.features.map((feat, idx) => (
                <span key={idx} className="cut-badge inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-orange-500/10 border border-orange-500/25 text-orange-600 dark:text-orange-300 font-label text-label-sm">
                  <span>{feat}</span>
                  <button type="button" onClick={() => removeFeatureTag(idx)} className="cursor-pointer hover:text-rose-500">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeatureTag();
                  }
                }}
                placeholder="Add feature and press Enter"
                className="glass-input flex-1 px-4 py-2"
              />
              <button type="button" onClick={addFeatureTag} className="cut-badge btn-glass px-4 py-2 text-orange-600 dark:text-orange-300 font-label text-label-md cursor-pointer">
                Add
              </button>
            </div>
          </div>

          <div className="sticky bottom-3 z-30 -mx-2 sm:-mx-3 px-4 py-3 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} className="w-4 h-4 rounded accent-orange-500" />
                <span className="font-label text-label-md">Active (Visible)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.is_featured} onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })} className="w-4 h-4 rounded accent-orange-500" />
                <span className="font-label text-label-md">Featured on Homepage</span>
              </label>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button type="button" onClick={() => setEditing(null)} className="cut-badge btn-glass flex-1 sm:flex-none px-5 py-2.5 font-label text-label-md cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="cut-btn btn-liquid flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 font-label text-label-md cursor-pointer disabled:opacity-60">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Service'}</span>
              </button>
            </div>
          </div>
        </WaterCard>
      )}

      <div className="flex flex-col gap-3.5">
        {loading ? (
          <WaterCard interactive={false} className="p-10 text-center text-light-on-surface-variant">Loading services...</WaterCard>
        ) : services.length === 0 ? (
          <WaterCard interactive={false} className="p-10 text-center text-light-on-surface-variant">
            No services found. Click "Add Service" to create your first offering.
          </WaterCard>
        ) : (
          services.map((srv, idx) => (
            <WaterCard key={srv.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="drop-orb w-12 h-12 text-orange-600 dark:text-orange-300 flex items-center justify-center shrink-0">
                    <DynamicIcon name={srv.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-headline text-title-md text-light-on-surface dark:text-white">
                        {srv.title}
                      </h3>
                      <span className="cut-badge px-2.5 py-0.5 bg-orange-500/12 border border-orange-500/25 font-mono text-label-sm text-[#ff8a3d]">
                        ₹{Number(
                          srv.base_price_inr > 0
                            ? srv.base_price_inr
                            : DEFAULT_SERVICE_INR_MAP[srv.slug] || Math.round((Number(srv.base_price) || 0) * 43)
                        ).toLocaleString('en-IN')}
                      </span>
                      <span className="cut-badge px-2.5 py-0.5 bg-emerald-500/12 border border-emerald-500/25 font-mono text-label-sm text-emerald-400">
                        ${Number(srv.base_price).toLocaleString('en-US')}
                      </span>
                      <span className="cut-badge px-2.5 py-0.5 bg-zinc-100 dark:bg-white/10 font-label text-label-sm text-light-on-surface-variant">
                        {srv.timeline}
                      </span>
                      {!srv.is_active && (
                        <span className="cut-badge px-2.5 py-0.5 bg-rose-500/15 text-rose-600 dark:text-rose-300 font-label text-label-sm">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {srv.short_desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleField(srv, 'is_featured')}
                    title="Toggle Featured"
                    className={`cut-badge p-2 border cursor-pointer ${
                      srv.is_featured
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
                        : 'btn-glass text-zinc-400'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(srv, 'is_active')}
                    className={`cut-badge px-3 py-1.5 font-label text-label-sm border cursor-pointer ${
                      srv.is_active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        : 'btn-glass text-zinc-500'
                    }`}
                  >
                    {srv.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button type="button" disabled={idx === 0} onClick={() => handleMove(idx, -1)} className="cut-badge btn-glass p-2 disabled:opacity-30 cursor-pointer" aria-label="Move up">
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={idx === services.length - 1} onClick={() => handleMove(idx, 1)} className="cut-badge btn-glass p-2 disabled:opacity-30 cursor-pointer" aria-label="Move down">
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => startEdit(srv)} className="cut-badge btn-glass p-2 text-orange-600 dark:text-orange-400 cursor-pointer" aria-label="Edit service">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(srv)} className="cut-badge p-2 text-rose-500 hover:bg-rose-500/15 cursor-pointer" aria-label="Delete service">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </WaterCard>
          ))
        )}
      </div>
    </div>
  );
}

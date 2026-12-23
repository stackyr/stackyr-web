import React, { useEffect, useState } from 'react';
import { Save, Upload, Trash2, Plus, CheckCircle2, Loader2, Globe, Sparkles, Wrench, Copy, ArrowUpRight, Palette } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ALLOWED_IMAGE_TYPES, validateUploadFile } from '../../lib/validation';
import {
  BANNER_THEME_LIST,
  BANNER_PATTERNS,
  BANNER_ICON_LIST,
  isCustomBannerStyle,
  extractCustomBannerConfig,
  serializeCustomBannerConfig,
  getBannerTheme,
  extractCouponFromText,
} from '../../lib/bannerThemes';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';

const ASSET_FIELDS = [
  { key: 'logo_url', label: 'Main Logo (Light Mode)', hint: 'PNG, SVG, or WebP' },
  { key: 'logo_dark_url', label: 'Dark Mode Logo', hint: 'Optional light-colored logo for dark mode' },
  { key: 'icon_url', label: 'Brand Icon / Mark', hint: 'Square icon (e.g. 128×128)' },
  { key: 'favicon_url', label: 'Browser Favicon', hint: 'PNG, ICO, or SVG (32×32 / 64×64)' },
];

const QUOTATION_ASSETS = [
  { key: 'default_signature_url', label: 'Default Authorized Signature', hint: 'Transparent PNG recommended — auto-applied to all quotations' },
  { key: 'default_stamp_url', label: 'Default Company Stamp / Seal', hint: 'Transparent PNG recommended — auto-stamped beside signature on all PDFs' },
];

export function AdminSettings() {
  const { settings, refreshConfig } = useSiteConfig();
  const notify = useToast();
  const [form, setForm] = useState({
    site_name: '',
    tagline: '',
    seo_title: '',
    seo_description: '',
    logo_url: '',
    logo_dark_url: '',
    icon_url: '',
    favicon_url: '',
    accent_color: '#0EA5E9',
    contact_email: '',
    admin_notification_email: '',
    phone: '',
    whatsapp: '',
    address: '',
    working_hours: '',
    social_links: [],
    banner_text: '',
    banner_active: false,
    banner_style: 'info',
    banner_link: '',
    footer_text: '',
    default_signatory_name: '',
    default_signatory_role: 'Authorized Signatory',
    default_signature_url: '',
    default_stamp_url: '',
    site_mode: 'live',
    maintenance_title: '',
    maintenance_message: '',
    launch_at: '',
    notify_enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        site_name: settings.site_name || '',
        tagline: settings.tagline || '',
        seo_title: settings.seo_title || '',
        seo_description: settings.seo_description || '',
        logo_url: settings.logo_url || '',
        logo_dark_url: settings.logo_dark_url || '',
        icon_url: settings.icon_url || '',
        favicon_url: settings.favicon_url || '',
        accent_color: settings.accent_color || '#0EA5E9',
        contact_email: settings.contact_email || '',
        admin_notification_email: settings.admin_notification_email || '',
        phone: settings.phone || '',
        whatsapp: settings.whatsapp || '',
        address: settings.address || '',
        working_hours: settings.working_hours || '',
        social_links: Array.isArray(settings.social_links) ? settings.social_links : [],
        banner_text: settings.banner_text || '',
        banner_active: Boolean(settings.banner_active),
        banner_style: settings.banner_style || 'info',
        banner_link: settings.banner_link || '',
        footer_text: settings.footer_text || '',
        default_signatory_name: settings.default_signatory_name || '',
        default_signatory_role: settings.default_signatory_role || 'Authorized Signatory',
        default_signature_url: settings.default_signature_url || '',
        default_stamp_url: settings.default_stamp_url || '',
        site_mode: settings.site_mode || 'live',
        maintenance_title: settings.maintenance_title || '',
        maintenance_message: settings.maintenance_message || '',
        launch_at: settings.launch_at
          ? new Date(new Date(settings.launch_at).getTime() - new Date(settings.launch_at).getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16)
          : '',
        notify_enabled: settings.notify_enabled !== false,
      });
    }
  }, [settings]);

  const handleAssetUpload = async (key, file) => {
    if (!file || !supabase) return;
    const check = validateUploadFile(file, { allowedTypes: ALLOWED_IMAGE_TYPES, maxMB: 5 });
    if (!check.ok) {
      setErrorMsg(check.error);
      notify.error(check.error);
      return;
    }
    setUploadingKey(key);
    setErrorMsg('');
    const label = key.replace(/_/g, ' ');
    const tid = notify.loading(`Uploading ${label}...`);
    try {
      const ext = file.name.split('.').pop();
      const filePath = `${key}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('brand-assets')
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(filePath);
      const publicUrl = urlData?.publicUrl || '';
      setForm((prev) => ({ ...prev, [key]: publicUrl }));
      const msg = `${label} uploaded! Click Save All Changes to persist.`;
      setToast(msg);
      notify.update(tid, 'success', msg);
    } catch (err) {
      const msg = err?.message || 'Failed to upload asset to brand-assets bucket.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setUploadingKey('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setErrorMsg('');
    setToast('');
    const tid = notify.loading('Saving branding & SEO settings...');
    try {
      const payload = {
        ...form,
        launch_at: form.launch_at ? new Date(form.launch_at).toISOString() : null,
      };
      let { error } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload }, { onConflict: 'id' });

      if (
        error &&
        (error.message?.includes('site_mode') ||
          error.message?.includes('maintenance_') ||
          error.message?.includes('launch_at') ||
          error.message?.includes('notify_enabled') ||
          error.message?.includes('banner_style') ||
          error.message?.includes('banner_link'))
      ) {
        const {
          site_mode: _sm,
          maintenance_title: _mt,
          maintenance_message: _mm,
          launch_at: _la,
          notify_enabled: _ne,
          banner_style: _bs,
          banner_link: _bl,
          ...withoutMode
        } = payload;
        const retryMode = await supabase
          .from('site_settings')
          .upsert({ id: 1, ...withoutMode }, { onConflict: 'id' });
        error = retryMode.error;
        if (!error) {
          await refreshConfig();
          const warnMsg = 'Saved general settings. Run the SQL migration to enable Coming Soon / Maintenance mode columns.';
          setToast(warnMsg);
          notify.update(tid, 'info', warnMsg);
          return;
        }
      }

      if (
        error &&
        (error.message?.includes('default_signatory') ||
          error.message?.includes('default_signature') ||
          error.message?.includes('default_stamp'))
      ) {
        const {
          default_signatory_name: _a,
          default_signatory_role: _b,
          default_signature_url: _c,
          default_stamp_url: _d,
          ...legacyForm
        } = payload;
        const retry = await supabase
          .from('site_settings')
          .upsert({ id: 1, ...legacyForm }, { onConflict: 'id' });
        error = retry.error;
        if (!error) {
          await refreshConfig();
          const warnMsg = 'Saved general settings. Run the 4-line SQL migration to save Signature & Stamp columns permanently.';
          setToast(warnMsg);
          notify.update(tid, 'info', warnMsg);
          return;
        }
      }

      if (error) throw error;
      await refreshConfig();
      const msg = 'Site branding, SEO, and email settings saved live.';
      setToast(msg);
      notify.update(tid, 'success', msg);
    } catch (err) {
      const msg = err?.message || 'Failed to save settings.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  const addSocialLink = () => {
    setForm((prev) => ({ ...prev, social_links: [...prev.social_links, { label: '', url: '' }] }));
  };

  const updateSocialLink = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.social_links];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, social_links: next };
    });
  };

  const removeSocialLink = (idx) => {
    setForm((prev) => ({ ...prev, social_links: prev.social_links.filter((_, i) => i !== idx) }));
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Branding, <span className="text-liquid-gradient">SEO &amp; Email</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Every logo, title, accent color, and notification address updates across the live site immediately.
          </p>
        </div>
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

      {/* Site Status: Live / Coming Soon / Maintenance Mode */}
      <WaterCard variant="lg" interactive={false} className="p-5 sm:p-6 gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-title-lg text-[var(--text)]">
              Site Availability &amp; Maintenance Mode
            </h2>
            <p className="text-[13.5px] text-[var(--muted)] mt-0.5">
              Switch the public site between Live, Coming Soon, or Maintenance. Admins always stay connected.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold border ${
              form.site_mode === 'live'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500 dark:text-emerald-300'
                : form.site_mode === 'coming_soon'
                  ? 'bg-[#ff5a00]/15 border-[#ff5a00]/35 text-[#ff8a3d]'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-500 dark:text-amber-300'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {form.site_mode === 'live'
              ? 'Public Site Live'
              : form.site_mode === 'coming_soon'
                ? 'Coming Soon Active'
                : 'Maintenance Active'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              key: 'live',
              label: 'Live Website',
              desc: 'Normal access for all visitors & clients.',
              icon: Globe,
            },
            {
              key: 'coming_soon',
              label: 'Coming Soon',
              desc: 'Launch teaser, countdown & waitlist. Admin-only login.',
              icon: Sparkles,
            },
            {
              key: 'maintenance',
              label: 'Maintenance',
              desc: 'Upgrade notice with ETA. Admin-only login.',
              icon: Wrench,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = form.site_mode === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, site_mode: opt.key }))}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'bg-[#ff5a00]/12 border-[#ff5a00] text-[var(--text)] shadow-[0_10px_28px_-14px_rgba(255,90,0,0.45)]'
                    : 'bg-[var(--bg-elev)] border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-hover)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${active ? 'text-[#ff5a00]' : ''}`} />
                  <span className="font-semibold text-[14px] text-[var(--text)]">{opt.label}</span>
                </div>
                <p className="text-[12px] leading-snug text-[var(--muted)]">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {form.site_mode !== 'live' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--line)]">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Custom Headline</span>
              <input
                type="text"
                value={form.maintenance_title}
                onChange={(e) => setForm({ ...form, maintenance_title: e.target.value })}
                placeholder={
                  form.site_mode === 'maintenance' ? "We'll be right back" : 'Something big is stacking'
                }
                className="glass-input px-4 py-2.5"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">
                {form.site_mode === 'maintenance' ? 'Expected Return Time (Optional)' : 'Launch Countdown Target (Optional)'}
              </span>
              <input
                type="datetime-local"
                value={form.launch_at}
                onChange={(e) => setForm({ ...form, launch_at: e.target.value })}
                className="glass-input px-4 py-2.5"
              />
            </label>

            <label className="md:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md">Custom Message</span>
              <textarea
                rows={2}
                value={form.maintenance_message}
                onChange={(e) => setForm({ ...form, maintenance_message: e.target.value })}
                placeholder="Tell visitors what to expect or when you will launch..."
                className="glass-input px-4 py-2.5"
              />
            </label>

            {form.site_mode === 'coming_soon' && (
              <label className="md:col-span-2 inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notify_enabled}
                  onChange={(e) => setForm({ ...form, notify_enabled: e.target.checked })}
                  className="w-5 h-5 rounded accent-orange-500"
                />
                <span className="text-[13.5px] text-[var(--text)]">
                  Show “Notify Me” early-access email waitlist form
                </span>
              </label>
            )}
          </div>
        )}
      </WaterCard>

      {/* Brand Assets Upload */}
      <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
          Brand Logos &amp; Favicon
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ASSET_FIELDS.map((asset) => {
            const url = form[asset.key];
            const isUploading = uploadingKey === asset.key;
            return (
              <div
                key={asset.key}
                className="rounded-[22px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10 p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-label text-label-md">{asset.label}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{asset.hint}</p>
                  </div>
                  {url && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, [asset.key]: '' }))}
                      className="cut-badge p-2 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                      title="Remove asset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
                  <div className="w-20 h-14 rounded-2xl bg-white/80 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-white/10 flex items-center justify-center overflow-hidden p-2 shrink-0">
                    {url ? (
                      <img src={url} alt={asset.label} className="max-w-full max-h-full object-contain" />
                    ) : (
                      <span className="font-mono text-label-sm text-zinc-400">Empty</span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-2">
                    <label className="cut-badge btn-glass inline-flex items-center justify-center gap-2 px-4 py-1.5 text-orange-600 dark:text-orange-300 font-label text-label-sm cursor-pointer w-fit">
                      {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      <span>{isUploading ? 'Uploading...' : 'Upload File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(asset.key, e.target.files?.[0])}
                      />
                    </label>
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setForm((prev) => ({ ...prev, [asset.key]: e.target.value }))}
                      placeholder="Or paste asset URL..."
                      className="glass-input w-full px-3 py-1.5 text-body-sm"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </WaterCard>

      {/* Default Quotation Signature & Company Stamp */}
      <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
        <div>
          <h2 className="font-headline text-title-lg">Default Quotation Signature &amp; Company Stamp</h2>
          <p className="font-body text-body-sm text-[var(--muted)] mt-0.5">
            Automatically embedded on every quotation PDF you build, download, email, or share via WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Default Signatory Name</span>
            <input
              type="text"
              value={form.default_signatory_name}
              onChange={(e) => setForm({ ...form, default_signatory_name: e.target.value })}
              placeholder="e.g. Soham Dutta"
              className="glass-input px-4 py-2.5"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Default Designation / Role</span>
            <input
              type="text"
              value={form.default_signatory_role}
              onChange={(e) => setForm({ ...form, default_signatory_role: e.target.value })}
              placeholder="e.g. Founder & Authorized Signatory"
              className="glass-input px-4 py-2.5"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {QUOTATION_ASSETS.map((asset) => {
            const url = form[asset.key] || '';
            const isUploading = uploadingKey === asset.key;
            return (
              <div
                key={asset.key}
                className="rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-label text-label-md">{asset.label}</p>
                    <p className="text-[12px] text-[var(--muted)]">{asset.hint}</p>
                  </div>
                  {url && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, [asset.key]: '' }))}
                      className="p-2 rounded-full text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Light paper preview so dark ink signatures & stamps read crisply */}
                  <div className="w-32 h-20 rounded-xl bg-[#fffaf2] border border-[#e2d2be] flex items-center justify-center overflow-hidden p-2 shrink-0">
                    {url ? (
                      <img src={url} alt={asset.label} className="max-w-full max-h-full object-contain" />
                    ) : (
                      <span className="font-mono text-[11px] text-[#a8998a]">Not set</span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-2">
                    <label className="p-btn py-1.5 px-4 text-[13px] w-fit cursor-pointer">
                      {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#ff5a00]" />}
                      <span>{isUploading ? 'Uploading...' : 'Upload PNG'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleAssetUpload(asset.key, e.target.files?.[0])}
                      />
                    </label>
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setForm((prev) => ({ ...prev, [asset.key]: e.target.value }))}
                      placeholder="Or paste image URL..."
                      className="glass-input w-full px-3 py-1.5 text-[12.5px]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </WaterCard>

      {/* Identity & SEO */}
      <WaterCard variant="lg" interactive={false} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <h2 className="md:col-span-2 font-headline text-title-lg">Identity, Theme &amp; SEO</h2>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Site Name</span>
            <input type="text" required value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Tagline</span>
            <input type="text" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">SEO Title</span>
            <input type="text" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Primary Liquid Accent Color</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.accent_color}
                onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                className="w-12 h-11 rounded-xl border border-white/60 cursor-pointer p-1 bg-transparent"
              />
              <input type="text" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className="glass-input flex-1 px-4 py-2.5 font-mono" />
            </div>
          </label>

          <label className="md:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-label-md">SEO Meta Description</span>
            <textarea rows={2} value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>
        </div>
      </WaterCard>

      {/* Contact & Email Notifications */}
      <WaterCard variant="lg" interactive={false} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <h2 className="md:col-span-2 font-headline text-title-lg">Contact &amp; Email Notifications</h2>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Public Contact Email</span>
            <input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Admin Notification Email</span>
            <input type="email" value={form.admin_notification_email} onChange={(e) => setForm({ ...form, admin_notification_email: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Phone Number</span>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">WhatsApp Number (with country code)</span>
            <input type="text" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="+14158903342" className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Office Address</span>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Working Hours</span>
            <input type="text" value={form.working_hours} onChange={(e) => setForm({ ...form, working_hours: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>
        </div>
      </WaterCard>

      {/* Banner, Footer & Social Links */}
      <WaterCard variant="lg" interactive={false} className="p-5 sm:p-6 gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-title-lg">Global Broadcast Banner &amp; Message Templates</h2>
            <p className="text-[13px] text-[var(--muted)] mt-0.5">
              Show an important announcement across the entire website — maintenance schedules, updates, or coupon promos.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 px-3.5 py-1.5 rounded-full bg-[var(--bg-elev)] border border-[var(--line)]">
            <input
              type="checkbox"
              checked={form.banner_active}
              onChange={(e) => setForm({ ...form, banner_active: e.target.checked })}
              className="w-4 h-4 rounded accent-orange-500"
            />
            <span className="font-label text-label-sm">
              {form.banner_active ? 'Banner ON' : 'Banner OFF'}
            </span>
          </label>
        </div>

        {/* One-Click Message Templates */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
            One-Click Templates
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              {
                label: 'Scheduled Maintenance',
                style: 'maintenance',
                text: 'Scheduled maintenance tonight 2:00–3:00 AM IST.',
                link: '',
              },
              {
                label: 'Service Update',
                style: 'emerald_pulse',
                text: 'New update live — faster scoping & live quote signing!',
                link: '/services',
              },
              {
                label: 'VIP Gold Promo',
                style: 'gold_ticket',
                text: '15% off your next build — use code WELCOME15',
                link: '/order?coupon=WELCOME15',
              },
              {
                label: 'Flash Drop',
                style: 'crimson_flash',
                text: 'Flash sale: flat $300 off with code LAUNCH300',
                link: '/order?coupon=LAUNCH300',
              },
              {
                label: 'Aurora Launch',
                style: 'cyber_aurora',
                text: 'Bookings open! Use code SAVE10 for 10% off',
                link: '/order?coupon=SAVE10',
              },
            ].map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    banner_text: tpl.text,
                    banner_style: tpl.style,
                    banner_link: tpl.link,
                    banner_active: true,
                  }))
                }
                className="px-3.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12.5px] font-medium text-[var(--text)] hover:border-[#ff5a00]/60 hover:text-[#ff8a3d] cursor-pointer transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Banner Art Theme Picker */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
            Banner Art Theme ({BANNER_THEME_LIST.length} Presets + Custom)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {BANNER_THEME_LIST.map((themeObj) => {
              const Icon = themeObj.icon;
              const active =
                !isCustomBannerStyle(form.banner_style) &&
                (form.banner_style === themeObj.key ||
                  (themeObj.key === 'emerald_pulse' && form.banner_style === 'service_update'));
              return (
                <button
                  key={themeObj.key}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, banner_style: themeObj.key }))}
                  className={`rounded-2xl overflow-hidden border text-left cursor-pointer transition-all ${
                    active
                      ? 'border-[#ff5a00] ring-2 ring-[#ff5a00]/40 scale-[1.01]'
                      : 'border-[var(--line)] hover:border-[var(--line-hover)]'
                  }`}
                >
                  <div className={`banner-art-base h-10 px-3 flex items-center justify-between ${themeObj.bgClass}`}>
                    <Icon className={`w-3.5 h-3.5 relative z-[1] ${themeObj.iconColor}`} />
                    <span className={`relative z-[1] font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full border border-dashed ${themeObj.chipClass}`}>
                      SAVE10
                    </span>
                  </div>
                  <div className="px-3 py-2 bg-[var(--bg-elev)]">
                    <p className="text-[12.5px] font-semibold text-[var(--text)] truncate">{themeObj.label}</p>
                    <p className="text-[10.5px] text-[var(--dim)]">{themeObj.tag}</p>
                  </div>
                </button>
              );
            })}

            {/* 8th Card: Custom Art & Colors Builder */}
            {(() => {
              const customActive = isCustomBannerStyle(form.banner_style);
              const customPreview = getBannerTheme(
                customActive ? form.banner_style : serializeCustomBannerConfig({})
              );
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (!customActive) {
                      setForm((prev) => ({
                        ...prev,
                        banner_style: serializeCustomBannerConfig({}),
                      }));
                    }
                  }}
                  className={`rounded-2xl overflow-hidden border text-left cursor-pointer transition-all ${
                    customActive
                      ? 'border-[#ff5a00] ring-2 ring-[#ff5a00]/40 scale-[1.01]'
                      : 'border-dashed border-[var(--line-hover)] hover:border-[#ff5a00]/60'
                  }`}
                >
                  <div
                    style={customPreview.bgStyle}
                    className={`banner-art-base h-10 px-3 flex items-center justify-between ${customPreview.bgClass}`}
                  >
                    <Palette className="w-3.5 h-3.5 relative z-[1]" style={customPreview.iconStyle} />
                    <span
                      style={customPreview.chipStyle}
                      className="relative z-[1] font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full border border-dashed"
                    >
                      CUSTOM
                    </span>
                  </div>
                  <div className="px-3 py-2 bg-[var(--bg-elev)]">
                    <p className="text-[12.5px] font-semibold text-[var(--text)] truncate">Custom Art</p>
                    <p className="text-[10.5px] text-[var(--dim)]">Colors · Pattern · Icon</p>
                  </div>
                </button>
              );
            })()}
          </div>
        </div>

        {/* Custom Art & Colors Controls */}
        {isCustomBannerStyle(form.banner_style) && (() => {
          const cfg = extractCustomBannerConfig(form.banner_style);
          const updateCustom = (patch) => {
            setForm((prev) => ({
              ...prev,
              banner_style: serializeCustomBannerConfig({ ...cfg, ...patch }),
            }));
          };
          return (
            <div className="rounded-2xl border border-[#ff5a00]/35 bg-[#ff5a00]/[0.05] p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#ff5a00]" />
                <span className="font-semibold text-[13.5px] text-[var(--text)]">
                  Custom Banner Art &amp; Color Designer
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'bg1', label: 'Start Color' },
                  { key: 'bg2', label: 'End Color' },
                  { key: 'text', label: 'Text Color' },
                  { key: 'accent', label: 'Chip / Accent' },
                ].map((c) => (
                  <label key={c.key} className="flex flex-col gap-1">
                    <span className="text-[11.5px] text-[var(--muted)]">{c.label}</span>
                    <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] p-1.5">
                      <input
                        type="color"
                        value={cfg[c.key]}
                        onChange={(e) => updateCustom({ [c.key]: e.target.value })}
                        className="w-8 h-7 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="font-mono text-[11px] text-[var(--text)] uppercase truncate">
                        {cfg[c.key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11.5px] text-[var(--muted)]">Art Pattern Overlay</span>
                <div className="flex flex-wrap gap-2">
                  {BANNER_PATTERNS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => updateCustom({ pattern: p.key })}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors ${
                        cfg.pattern === p.key
                          ? 'bg-[#ff5a00] border-[#ff5a00] text-[#140800] font-semibold'
                          : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11.5px] text-[var(--muted)]">Banner Icon</span>
                <div className="flex flex-wrap gap-2">
                  {BANNER_ICON_LIST.map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateCustom({ icon: key })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors ${
                        cfg.icon === key
                          ? 'bg-[#ff5a00] border-[#ff5a00] text-[#140800] font-semibold'
                          : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Live Banner Preview */}
        {(() => {
          const previewTheme = getBannerTheme(form.banner_style || 'info');
          const PreviewIcon = previewTheme.icon;
          const previewCode = extractCouponFromText(form.banner_text);
          return (
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
                Live Preview (Single-Line Slim Mobile Height)
              </span>
              <div
                style={previewTheme.bgStyle}
                className={`banner-art-base rounded-xl px-3 py-2 min-h-[34px] text-[12px] font-medium flex items-center justify-center gap-2 ${previewTheme.bgClass}`}
              >
                <span className="relative z-[1] inline-flex items-center gap-1.5 min-w-0">
                  <PreviewIcon style={previewTheme.iconStyle} className={`w-3.5 h-3.5 shrink-0 ${previewTheme.iconColor}`} />
                  <span className="truncate">{form.banner_text || 'Your slim top announcement preview appears here...'}</span>
                </span>
                {previewCode && (
                  <span
                    style={previewTheme.chipStyle}
                    className={`relative z-[1] inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed font-mono text-[10.5px] font-bold shrink-0 ${previewTheme.chipClass}`}
                  >
                    <span>{previewCode}</span>
                    <Copy className="w-3 h-3" />
                  </span>
                )}
                {form.banner_link && (
                  <span
                    style={previewTheme.linkStyle}
                    className={`relative z-[1] inline-flex items-center gap-0.5 text-[11.5px] font-semibold shrink-0 ${previewTheme.linkClass}`}
                  >
                    <span>View</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-[var(--dim)]">
                Tip: Include <code className="font-mono text-[#ff8a3d]">use code SAVE10</code> anywhere in the message to automatically show a 1-click Copy button pill. Your active Public Coupon Banner always keeps its own dedicated Coupon Tag icon (never inherits the Maintenance wrench).
              </p>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 p-4 rounded-[22px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10">
          <label className="md:col-span-8 flex flex-col gap-1.5">
            <span className="font-label text-label-sm">Banner Message (Keep short for sleek single-line mobile display)</span>
            <input
              type="text"
              value={form.banner_text}
              onChange={(e) => setForm({ ...form, banner_text: e.target.value })}
              placeholder="e.g. 15% off your build — use code WELCOME15"
              className="glass-input w-full px-4 py-2.5"
            />
          </label>
          <label className="md:col-span-4 flex flex-col gap-1.5">
            <span className="font-label text-label-sm">Optional Link</span>
            <input
              type="text"
              value={form.banner_link}
              onChange={(e) => setForm({ ...form, banner_link: e.target.value })}
              placeholder="/order?coupon=WELCOME15"
              className="glass-input w-full px-3.5 py-2.5"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md">Footer Copyright Text</span>
          <input type="text" value={form.footer_text} onChange={(e) => setForm({ ...form, footer_text: e.target.value })} className="glass-input px-4 py-2.5" />
        </label>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md">Social Links</span>
            <button
              type="button"
              onClick={addSocialLink}
              className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 text-orange-600 dark:text-orange-300 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>
          {form.social_links.map((link, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <input
                type="text"
                placeholder="Label (e.g. LinkedIn)"
                value={link.label}
                onChange={(e) => updateSocialLink(idx, 'label', e.target.value)}
                className="glass-input sm:col-span-4 px-3.5 py-2"
              />
              <input
                type="url"
                placeholder="https://..."
                value={link.url}
                onChange={(e) => updateSocialLink(idx, 'url', e.target.value)}
                className="glass-input sm:col-span-7 px-3.5 py-2"
              />
              <button
                type="button"
                onClick={() => removeSocialLink(idx)}
                className="sm:col-span-1 cut-badge p-2 text-rose-500 hover:bg-rose-500/15 justify-self-end cursor-pointer"
                aria-label="Remove social link"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </WaterCard>

      {/* Sticky Bottom Save Action Bar */}
      <div className="sticky bottom-3 z-30 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12.5px] sm:text-[13px] text-[var(--muted)]">
          Changes apply live across the entire website once saved.
        </span>
        <button
          type="submit"
          disabled={saving}
          className="cut-btn btn-liquid w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 font-label text-label-md disabled:opacity-60 cursor-pointer shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
        </button>
      </div>
    </form>
  );
}

import React, { useEffect, useState } from 'react';
import { Save, Upload, Trash2, Plus, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ALLOWED_IMAGE_TYPES, validateUploadFile } from '../../lib/validation';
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
    footer_text: '',
    default_signatory_name: '',
    default_signatory_role: 'Authorized Signatory',
    default_signature_url: '',
    default_stamp_url: '',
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
        footer_text: settings.footer_text || '',
        default_signatory_name: settings.default_signatory_name || '',
        default_signatory_role: settings.default_signatory_role || 'Authorized Signatory',
        default_signature_url: settings.default_signature_url || '',
        default_stamp_url: settings.default_stamp_url || '',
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
      let { error } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...form }, { onConflict: 'id' });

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
        } = form;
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
    <form onSubmit={handleSave} className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Branding, <span className="text-liquid-gradient">SEO &amp; Email</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Every logo, title, accent color, and notification address updates across the live site immediately.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="cut-btn btn-liquid inline-flex items-center gap-2 px-6 py-3 font-label text-label-lg disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Save All Changes</span>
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
      <WaterCard variant="lg" interactive={false} className="p-6 gap-5">
        <h2 className="font-headline text-title-lg">Announcement Banner, Footer &amp; Social Links</h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[22px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10">
          <div className="flex-1">
            <p className="font-label text-label-md">Announcement Banner</p>
            <input
              type="text"
              value={form.banner_text}
              onChange={(e) => setForm({ ...form, banner_text: e.target.value })}
              placeholder="Top announcement text..."
              className="glass-input mt-2 w-full px-4 py-2"
            />
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={form.banner_active}
              onChange={(e) => setForm({ ...form, banner_active: e.target.checked })}
              className="w-5 h-5 rounded accent-orange-500"
            />
            <span className="font-label text-label-md">Show Banner</span>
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
    </form>
  );
}

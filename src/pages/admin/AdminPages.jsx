import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Eye, CheckCircle2, Loader2, ExternalLink, Code2, SlidersHorizontal } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { WaterCard } from '../../components/WaterCard';
import { HomeSectionsEditor } from '../../components/admin/HomeSectionsEditor';

const SYSTEM_SLUGS = ['home', 'about', 'contact', 'privacy-policy', 'terms', 'refund-policy', 'cookies'];

export function AdminPages() {
  const { refreshConfig } = useSiteConfig();
  const notify = useToast();
  const [pages, setPages] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('home');
  const [editorMode, setEditorMode] = useState('visual'); // 'visual' | 'code'
  const [form, setForm] = useState({
    id: null,
    slug: '',
    title: '',
    seo_title: '',
    seo_description: '',
    is_published: true,
    content_markdown: '',
    content_json_obj: {},
    content_json_str: '{}',
    updated_at: null,
  });
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [newSlug, setNewSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const hydrateForm = (page) => {
    const obj = page.content_json || {};
    setForm({
      id: page.id,
      slug: page.slug,
      title: page.title || '',
      seo_title: page.seo_title || '',
      seo_description: page.seo_description || '',
      is_published: Boolean(page.is_published),
      content_markdown: page.content_markdown || '',
      content_json_obj: obj,
      content_json_str: JSON.stringify(obj, null, 2),
      updated_at: page.updated_at,
    });
  };

  const loadPages = async (focusSlug) => {
    if (!supabase) return;
    const { data, error } = await supabase.from('site_pages').select('*').order('slug', { ascending: true });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const list = data || [];
    setPages(list);
    const targetSlug = focusSlug || selectedSlug;
    const found = list.find((p) => p.slug === targetSlug) || list[0];
    if (found) {
      setSelectedSlug(found.slug);
      hydrateForm(found);
      if (found.slug === 'home') setEditorMode('visual');
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const selectPage = (page) => {
    setSelectedSlug(page.slug);
    setToast('');
    setErrorMsg('');
    hydrateForm(page);
    setEditorMode(page.slug === 'home' ? 'visual' : 'code');
  };

  const handleVisualChange = (nextObj) => {
    setForm((prev) => ({
      ...prev,
      content_json_obj: nextObj,
      content_json_str: JSON.stringify(nextObj, null, 2),
    }));
  };

  const handleRawJsonChange = (raw) => {
    let nextObj = form.content_json_obj;
    try {
      nextObj = raw.trim() ? JSON.parse(raw) : {};
    } catch {
      // Keep last valid object while user types JSON
    }
    setForm((prev) => ({ ...prev, content_json_str: raw, content_json_obj: nextObj }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase || !form.id) return;
    setSaving(true);
    setErrorMsg('');
    setToast('');
    const tid = notify.loading(`Saving "${form.title}"...`);
    try {
      let parsedJson = form.content_json_obj;
      if (editorMode === 'code' || form.slug !== 'home') {
        parsedJson = form.content_json_str.trim() ? JSON.parse(form.content_json_str) : {};
      }
      const { error } = await supabase
        .from('site_pages')
        .update({
          title: form.title,
          seo_title: form.seo_title,
          seo_description: form.seo_description,
          is_published: form.is_published,
          content_markdown: form.content_markdown,
          content_json: parsedJson,
        })
        .eq('id', form.id);

      if (error) throw error;
      await loadPages(form.slug);
      await refreshConfig();
      const msg = `Saved "${form.title}" (${form.slug}) live.`;
      setToast(msg);
      notify.update(tid, 'success', msg);
    } catch (err) {
      const msg = err?.message || 'Invalid JSON or failed to save page.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustomPage = async (e) => {
    e.preventDefault();
    if (!supabase || !newTitle.trim()) return;
    setErrorMsg('');
    const slug = (newSlug.trim() || newTitle).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!slug) return;

    const tid = notify.loading(`Creating "/page/${slug}"...`);
    const { error } = await supabase.from('site_pages').insert({
      slug,
      title: newTitle.trim(),
      seo_title: newTitle.trim(),
      seo_description: '',
      content_markdown: `## ${newTitle.trim()}\n\nWrite your custom page content here.`,
      content_json: {},
      is_published: true,
    });
    if (error) {
      setErrorMsg(error.message);
      notify.update(tid, 'error', error.message);
      return;
    }
    setNewSlug('');
    setNewTitle('');
    setNewPageOpen(false);
    setToast(`Created custom page "/page/${slug}".`);
    notify.update(tid, 'success', `Created custom page "/page/${slug}".`);
    await loadPages(slug);
    await refreshConfig();
  };

  const handleDeleteCustom = async () => {
    if (!form.id || SYSTEM_SLUGS.includes(form.slug)) return;
    if (!window.confirm(`Delete custom page "/page/${form.slug}"?`)) return;
    const tid = notify.loading(`Deleting "/page/${form.slug}"...`);
    const { error } = await supabase.from('site_pages').delete().eq('id', form.id);
    if (error) {
      notify.update(tid, 'error', error.message);
      return;
    }
    setToast(`Deleted "/page/${form.slug}".`);
    notify.update(tid, 'success', `Deleted "/page/${form.slug}".`);
    await loadPages('home');
    await refreshConfig();
  };

  const publicUrlForSlug = (slug) => {
    if (slug === 'home') return '/';
    if (SYSTEM_SLUGS.includes(slug)) return `/${slug}`;
    return `/page/${slug}`;
  };

  const isHomeVisual = form.slug === 'home' && editorMode === 'visual';

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-zinc-950 dark:text-white">
            Pages &amp; <span className="text-liquid-gradient">Legal CMS</span>
          </h1>
          <p className="font-body text-body-md text-zinc-600 dark:text-zinc-400">
            Visually customize Hero, Team Members, Client Reviews, Selected Work, FAQs, Contact copy, and legal pages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewPageOpen((v) => !v)}
          className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2.5 font-label text-label-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Page</span>
        </button>
      </div>

      {newPageOpen && (
        <WaterCard as="form" onSubmit={handleCreateCustomPage} interactive={false} className="p-5">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex-1 min-w-[200px] flex flex-col gap-1">
              <span className="font-label text-label-sm">Page Title</span>
              <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Case Studies" className="glass-input px-4 py-2" />
            </label>
            <label className="flex-1 min-w-[200px] flex flex-col gap-1">
              <span className="font-label text-label-sm">Custom URL Slug (/page/slug)</span>
              <input type="text" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="case-studies" className="glass-input px-4 py-2 font-mono text-body-sm" />
            </label>
            <button type="submit" className="cut-btn btn-liquid px-5 py-2.5 font-label text-label-md cursor-pointer">
              Create Page
            </button>
          </div>
        </WaterCard>
      )}

      {toast && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-4 py-3 text-body-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 px-4 py-3 text-body-sm">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {pages.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPage(p)}
            className={`cut-badge px-4 py-2 font-label text-label-sm cursor-pointer whitespace-nowrap shrink-0 ${
              selectedSlug === p.slug ? 'btn-liquid' : 'btn-glass text-zinc-700 dark:text-zinc-200'
            }`}
          >
            {p.title || p.slug}
            {!p.is_published && ' (Draft)'}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 ${isHomeVisual ? '' : 'xl:grid-cols-12'} gap-6 items-start`}>
        <WaterCard
          as="form"
          onSubmit={handleSave}
          variant="lg"
          interactive={false}
          className={`${isHomeVisual ? 'w-full' : 'xl:col-span-7'} p-6 gap-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-white/10 pb-3">
            <div>
              <span className="font-mono text-label-sm text-orange-500">
                Route: {publicUrlForSlug(form.slug)}
              </span>
              {form.updated_at && (
                <p className="font-body text-body-sm text-zinc-500">
                  Last updated: {new Date(form.updated_at).toLocaleString()}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {form.slug === 'home' && (
                <div className="inline-flex rounded-full bg-zinc-900/5 dark:bg-white/5 p-1 border border-zinc-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setEditorMode('visual')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                      editorMode === 'visual' ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950' : 'text-zinc-500'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode('code')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                      editorMode === 'code' ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950' : 'text-zinc-500'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" /> JSON
                  </button>
                </div>
              )}

              <a
                href={publicUrlForSlug(form.slug)}
                target="_blank"
                rel="noreferrer"
                className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 font-label text-label-sm"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open</span>
              </a>
              {!SYSTEM_SLUGS.includes(form.slug) && (
                <button type="button" onClick={handleDeleteCustom} className="cut-badge p-2 text-rose-500 hover:bg-rose-500/15 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Page Title</span>
              <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="glass-input px-4 py-2.5" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">SEO Title</span>
              <input type="text" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="glass-input px-4 py-2.5" />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">SEO Description</span>
            <input type="text" value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="glass-input px-4 py-2.5" />
          </label>

          {isHomeVisual ? (
            <HomeSectionsEditor data={form.content_json_obj} onChange={handleVisualChange} />
          ) : (
            <>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Markdown Content</span>
                <textarea rows={10} value={form.content_markdown} onChange={(e) => setForm({ ...form, content_markdown: e.target.value })} className="glass-input px-4 py-3 font-mono text-body-sm" />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Structured Sections JSON</span>
                <textarea rows={10} value={form.content_json_str} onChange={(e) => handleRawJsonChange(e.target.value)} className="glass-input px-4 py-3 font-mono text-body-sm" />
              </label>
            </>
          )}

          <div className="sticky bottom-3 z-30 -mx-2 sm:-mx-3 px-4 py-3 rounded-2xl bg-[var(--card)]/95 backdrop-blur-md border border-[var(--line)] shadow-[0_18px_45px_-14px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} className="w-4 h-4 rounded accent-orange-500" />
              <span className="font-label text-label-md">Published</span>
            </label>

            <button type="submit" disabled={saving} className="cut-btn btn-liquid w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 font-label text-label-md cursor-pointer disabled:opacity-60">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Page'}</span>
            </button>
          </div>
        </WaterCard>

        {!isHomeVisual && (
          <WaterCard variant="lg" interactive={false} className="xl:col-span-5 p-6 gap-4 xl:sticky xl:top-2">
            <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-white/10 pb-3">
              <Eye className="w-4 h-4 text-orange-500" />
              <h2 className="font-headline text-title-md">Live Markdown Preview</h2>
            </div>

            <div className="max-h-[680px] overflow-y-auto pr-1">
              <h3 className="font-headline text-headline-md text-zinc-950 dark:text-white mb-2">
                {form.title}
              </h3>
              {form.content_markdown ? (
                <MarkdownRenderer content={form.content_markdown} />
              ) : (
                <p className="font-body text-body-sm text-zinc-500">
                  This page renders structured sections from its visual editor / JSON configuration.
                </p>
              )}
            </div>
          </WaterCard>
        )}
      </div>
    </div>
  );
}

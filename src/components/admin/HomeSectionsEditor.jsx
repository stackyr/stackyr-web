import React, { useState } from 'react';
import { Plus, Trash2, Upload, Loader2, ChevronDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ALLOWED_IMAGE_TYPES, validateUploadFile } from '../../lib/validation';
import { useToast } from '../../context/ToastContext';

const SECTION_TABS = [
  { key: 'hero', label: 'Hero & Chat' },
  { key: 'team', label: 'Team Members' },
  { key: 'reviews', label: 'Client Reviews' },
  { key: 'showcase', label: 'Selected Work' },
  { key: 'process', label: 'Process & Headings' },
  { key: 'faqs', label: 'FAQs' },
  { key: 'contact_cta', label: 'Contact & CTA' },
];

export function HomeSectionsEditor({ data, onChange }) {
  const notify = useToast();
  const [activeTab, setActiveTab] = useState('team');
  const [uploadingId, setUploadingId] = useState('');

  const update = (patch) => onChange({ ...data, ...patch });

  const uploadImage = async (keyId, file, onUrl) => {
    if (!file || !supabase) return;
    const check = validateUploadFile(file, { allowedTypes: ALLOWED_IMAGE_TYPES, maxMB: 5 });
    if (!check.ok) {
      notify.error(check.error);
      return;
    }
    setUploadingId(keyId);
    const tid = notify.loading(`Uploading ${file.name}...`);
    try {
      const ext = file.name.split('.').pop();
      const path = `cms-${keyId}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('brand-assets').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(path);
      if (urlData?.publicUrl) onUrl(urlData.publicUrl);
      notify.update(tid, 'success', 'Image uploaded! Click Save Page to publish.');
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Upload failed. Ensure brand-assets bucket exists.');
    } finally {
      setUploadingId('');
    }
  };

  const team = Array.isArray(data.team_members) ? data.team_members : [];
  const reviews = Array.isArray(data.reviews) ? data.reviews : [];
  const showcase = Array.isArray(data.showcase_items) ? data.showcase_items : [];
  const processSteps = Array.isArray(data.process_steps) ? data.process_steps : [];
  const faqs = Array.isArray(data.faqs) ? data.faqs : [];
  const chat = data.chat_preview || {};
  const quickPrompts = Array.isArray(chat.quick_prompts) ? chat.quick_prompts : [];
  const cta = data.cta_banner || {};

  const updateListItem = (listKey, list, idx, field, value) => {
    const next = [...list];
    next[idx] = { ...next[idx], [field]: value };
    update({ [listKey]: next });
  };

  const removeListItem = (listKey, list, idx) => {
    update({ [listKey]: list.filter((_, i) => i !== idx) });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Section Tab Pills (Horizontal thumb-swipe strip on mobile) */}
      <div className="flex flex-nowrap sm:flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)] overflow-x-auto no-scrollbar">
        {SECTION_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-1.5 rounded-xl font-label text-label-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#ff5a00] text-[#140800] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* HERO & CHAT */}
      {activeTab === 'hero' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Hero Badge</span>
              <input type="text" value={data.hero_badge || ''} onChange={(e) => update({ hero_badge: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Hero Primary Button</span>
              <input type="text" value={data.hero_cta_primary || ''} onChange={(e) => update({ hero_cta_primary: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Hero Headline</span>
            <input type="text" value={data.hero_title || ''} onChange={(e) => update({ hero_title: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Hero Subtitle</span>
            <textarea rows={2} value={data.hero_subtitle || ''} onChange={(e) => update({ hero_subtitle: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Hero Secondary Button</span>
            <input type="text" value={data.hero_cta_secondary || ''} onChange={(e) => update({ hero_cta_secondary: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </label>

          <div className="pt-3 border-t border-zinc-200 dark:border-white/10 flex flex-col gap-3">
            <p className="font-headline text-title-md">Mini AI Chat Preview Card</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Title" value={chat.title || ''} onChange={(e) => update({ chat_preview: { ...chat, title: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />
              <input type="text" placeholder="Subtitle" value={chat.subtitle || ''} onChange={(e) => update({ chat_preview: { ...chat, subtitle: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />
              <input type="text" placeholder="Version (v2.4)" value={chat.version || ''} onChange={(e) => update({ chat_preview: { ...chat, version: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm font-mono" />
            </div>
            <input type="text" placeholder="Assistant Prompt" value={chat.assistant_prompt || ''} onChange={(e) => update({ chat_preview: { ...chat, assistant_prompt: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />

            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm">Quick Prompt Chips</span>
              <button
                type="button"
                onClick={() =>
                  update({
                    chat_preview: {
                      ...chat,
                      quick_prompts: [...quickPrompts, { label: 'New Chip', prompt: 'Describe your project...' }],
                    },
                  })
                }
                className="cut-badge btn-glass inline-flex items-center gap-1 px-3 py-1 font-label text-label-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Chip
              </button>
            </div>
            {quickPrompts.map((qp, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Label"
                  value={qp.label || ''}
                  onChange={(e) => {
                    const next = [...quickPrompts];
                    next[idx] = { ...next[idx], label: e.target.value };
                    update({ chat_preview: { ...chat, quick_prompts: next } });
                  }}
                  className="glass-input sm:col-span-4 px-3 py-1.5 text-body-sm"
                />
                <input
                  type="text"
                  placeholder="Reply text"
                  value={qp.prompt || ''}
                  onChange={(e) => {
                    const next = [...quickPrompts];
                    next[idx] = { ...next[idx], prompt: e.target.value };
                    update({ chat_preview: { ...chat, quick_prompts: next } });
                  }}
                  className="glass-input sm:col-span-7 px-3 py-1.5 text-body-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    update({
                      chat_preview: {
                        ...chat,
                        quick_prompts: quickPrompts.filter((_, i) => i !== idx),
                      },
                    })
                  }
                  className="sm:col-span-1 cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TEAM MEMBERS */}
      {activeTab === 'team' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Section Heading</span>
              <input type="text" value={data.team_heading || ''} onChange={(e) => update({ team_heading: e.target.value })} placeholder="Meet Our Core Team" className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Section Subheading</span>
              <input type="text" value={data.team_subheading || ''} onChange={(e) => update({ team_subheading: e.target.value })} placeholder="Senior engineers, designers, and architects." className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-headline text-title-md">Team Members ({team.length})</span>
            <button
              type="button"
              onClick={() =>
                update({
                  team_members: [
                    ...team,
                    { name: 'New Member', role: 'Role Title', bio: 'Short bio...', initials: 'NM', tag: 'Product', avatar: '' },
                  ],
                })
              }
              className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Member
            </button>
          </div>

          {team.length === 0 && (
            <p className="text-body-sm text-zinc-500 p-4 rounded-xl border border-dashed border-zinc-300 dark:border-white/10">
              No custom team members saved yet. Click "Add Member" to customize (or leave empty to use starter defaults).
            </p>
          )}

          {team.map((m, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-zinc-900/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-orange-500">Member #{idx + 1}</span>
                <button type="button" onClick={() => removeListItem('team_members', team, idx)} className="cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Full Name" value={m.name || ''} onChange={(e) => updateListItem('team_members', team, idx, 'name', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Role / Title" value={m.role || ''} onChange={(e) => updateListItem('team_members', team, idx, 'role', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Tag (e.g. UI / UX)" value={m.tag || ''} onChange={(e) => updateListItem('team_members', team, idx, 'tag', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Initials (e.g. AS)" value={m.initials || ''} onChange={(e) => updateListItem('team_members', team, idx, 'initials', e.target.value)} className="glass-input px-3 py-2 text-body-sm font-mono" />
              </div>
              <textarea rows={2} placeholder="Short bio" value={m.bio || ''} onChange={(e) => updateListItem('team_members', team, idx, 'bio', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
              <div className="flex flex-wrap items-center gap-2">
                <input type="url" placeholder="Avatar image URL (optional)" value={m.avatar || ''} onChange={(e) => updateListItem('team_members', team, idx, 'avatar', e.target.value)} className="glass-input flex-1 min-w-[180px] px-3 py-1.5 text-body-sm" />
                <label className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 font-label text-label-sm cursor-pointer">
                  {uploadingId === `team-${idx}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload Photo</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(`team-${idx}`, e.target.files?.[0], (url) => updateListItem('team_members', team, idx, 'avatar', url))} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CLIENT REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Section Heading</span>
              <input type="text" value={data.reviews_heading || ''} onChange={(e) => update({ reviews_heading: e.target.value })} placeholder="Loved by Founders & Teams" className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Section Subheading</span>
              <input type="text" value={data.reviews_subheading || ''} onChange={(e) => update({ reviews_subheading: e.target.value })} placeholder="Real feedback from startups and brands." className="glass-input px-3.5 py-2 text-body-sm" />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-headline text-title-md">Client Reviews ({reviews.length})</span>
            <button
              type="button"
              onClick={() =>
                update({
                  reviews: [
                    ...reviews,
                    { name: 'Client Name', company: 'Company', project: 'Web App', rating: 5, quote: 'Amazing experience!', initials: 'CN' },
                  ],
                })
              }
              className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Review
            </button>
          </div>

          {reviews.map((r, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-zinc-900/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-orange-500">Review #{idx + 1}</span>
                <button type="button" onClick={() => removeListItem('reviews', reviews, idx)} className="cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Client Name" value={r.name || ''} onChange={(e) => updateListItem('reviews', reviews, idx, 'name', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Company" value={r.company || ''} onChange={(e) => updateListItem('reviews', reviews, idx, 'company', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Project Type" value={r.project || ''} onChange={(e) => updateListItem('reviews', reviews, idx, 'project', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={r.rating || 5} onChange={(e) => updateListItem('reviews', reviews, idx, 'rating', Number(e.target.value))} className="glass-input px-3 py-2 text-body-sm">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                  <input type="text" placeholder="Initials" value={r.initials || ''} onChange={(e) => updateListItem('reviews', reviews, idx, 'initials', e.target.value)} className="glass-input px-3 py-2 text-body-sm font-mono" />
                </div>
              </div>
              <textarea rows={2} placeholder="Client quote..." value={r.quote || ''} onChange={(e) => updateListItem('reviews', reviews, idx, 'quote', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
            </div>
          ))}
        </div>
      )}

      {/* SELECTED WORK / SHOWCASE */}
      {activeTab === 'showcase' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input type="text" placeholder="Section Heading" value={data.showcase_heading || ''} onChange={(e) => update({ showcase_heading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Section Subheading" value={data.showcase_subheading || ''} onChange={(e) => update({ showcase_subheading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-headline text-title-md">Showcase Projects ({showcase.length})</span>
            <button
              type="button"
              onClick={() =>
                update({
                  showcase_items: [
                    ...showcase,
                    { title: 'New Project', subtitle: 'Web App • 4 Weeks', tag: 'SaaS', image: '/images/image_1.png', colSpan: 'md:col-span-6' },
                  ],
                })
              }
              className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Project
            </button>
          </div>
          {showcase.map((item, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-zinc-900/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-orange-500">Project #{idx + 1}</span>
                <button type="button" onClick={() => removeListItem('showcase_items', showcase, idx)} className="cut-badge p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Title" value={item.title || ''} onChange={(e) => updateListItem('showcase_items', showcase, idx, 'title', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Subtitle" value={item.subtitle || ''} onChange={(e) => updateListItem('showcase_items', showcase, idx, 'subtitle', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <input type="text" placeholder="Tag (SaaS/Commerce)" value={item.tag || ''} onChange={(e) => updateListItem('showcase_items', showcase, idx, 'tag', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
                <select value={item.colSpan || 'md:col-span-6'} onChange={(e) => updateListItem('showcase_items', showcase, idx, 'colSpan', e.target.value)} className="glass-input px-3 py-2 text-body-sm">
                  <option value="md:col-span-7">Wide (7 cols)</option>
                  <option value="md:col-span-5">Compact (5 cols)</option>
                  <option value="md:col-span-6">Half (6 cols)</option>
                  <option value="md:col-span-4">Third (4 cols)</option>
                  <option value="md:col-span-8">Large (8 cols)</option>
                  <option value="md:col-span-12">Full (12 cols)</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input type="text" placeholder="Image URL (/images/...)" value={item.image || ''} onChange={(e) => updateListItem('showcase_items', showcase, idx, 'image', e.target.value)} className="glass-input flex-1 min-w-[180px] px-3 py-1.5 text-body-sm" />
                <label className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 font-label text-label-sm cursor-pointer">
                  {uploadingId === `work-${idx}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload Image</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(`work-${idx}`, e.target.files?.[0], (url) => updateListItem('showcase_items', showcase, idx, 'image', url))} />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PROCESS & SERVICES HEADINGS */}
      {activeTab === 'process' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input type="text" placeholder="Services Heading" value={data.services_heading || ''} onChange={(e) => update({ services_heading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Services Subheading" value={data.services_subheading || ''} onChange={(e) => update({ services_subheading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Process Heading" value={data.process_heading || ''} onChange={(e) => update({ process_heading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Process Subheading" value={data.process_subheading || ''} onChange={(e) => update({ process_subheading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="font-headline text-title-md">Process Steps ({processSteps.length})</span>
            <button
              type="button"
              onClick={() => update({ process_steps: [...processSteps, { step: processSteps.length + 1, title: 'New Step', desc: 'Description...' }] })}
              className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Step
            </button>
          </div>
          {processSteps.map((st, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-zinc-900/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
              <input type="number" value={st.step || idx + 1} onChange={(e) => updateListItem('process_steps', processSteps, idx, 'step', Number(e.target.value))} className="glass-input sm:col-span-2 px-3 py-2 font-mono text-body-sm" />
              <input type="text" placeholder="Step Title" value={st.title || ''} onChange={(e) => updateListItem('process_steps', processSteps, idx, 'title', e.target.value)} className="glass-input sm:col-span-4 px-3 py-2 text-body-sm" />
              <input type="text" placeholder="Description" value={st.desc || ''} onChange={(e) => updateListItem('process_steps', processSteps, idx, 'desc', e.target.value)} className="glass-input sm:col-span-5 px-3 py-2 text-body-sm" />
              <button type="button" onClick={() => removeListItem('process_steps', processSteps, idx)} className="sm:col-span-1 cut-badge p-2 text-rose-500 hover:bg-rose-500/15 justify-self-end cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* FAQS */}
      {activeTab === 'faqs' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input type="text" placeholder="FAQ Heading" value={data.faq_heading || ''} onChange={(e) => update({ faq_heading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="FAQ Subheading" value={data.faq_subheading || ''} onChange={(e) => update({ faq_subheading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-headline text-title-md">FAQ Items ({faqs.length})</span>
            <button
              type="button"
              onClick={() => update({ faqs: [...faqs, { q: 'New question?', a: 'Answer here...' }] })}
              className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ
            </button>
          </div>
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-zinc-900/5 dark:bg-white/5 border border-zinc-200 dark:border-white/10 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <input type="text" placeholder="Question" value={faq.q || ''} onChange={(e) => updateListItem('faqs', faqs, idx, 'q', e.target.value)} className="glass-input flex-1 px-3 py-2 text-body-sm" />
                <button type="button" onClick={() => removeListItem('faqs', faqs, idx)} className="cut-badge p-2 text-rose-500 hover:bg-rose-500/15 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea rows={2} placeholder="Answer" value={faq.a || ''} onChange={(e) => updateListItem('faqs', faqs, idx, 'a', e.target.value)} className="glass-input px-3 py-2 text-body-sm" />
            </div>
          ))}
        </div>
      )}

      {/* CONTACT & BOTTOM CTA */}
      {activeTab === 'contact_cta' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <p className="font-headline text-title-md">Home Contact Section Copy</p>
            <p className="font-body text-body-sm text-zinc-500">
              Email, phone, WhatsApp, and address pull directly from <strong>Branding &amp; SEO</strong>.
            </p>
            <input type="text" placeholder="Contact Badge (e.g. Contact Us)" value={data.contact_badge || ''} onChange={(e) => update({ contact_badge: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Contact Heading" value={data.contact_heading || ''} onChange={(e) => update({ contact_heading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
            <textarea rows={2} placeholder="Contact Subheading" value={data.contact_subheading || ''} onChange={(e) => update({ contact_subheading: e.target.value })} className="glass-input px-3.5 py-2 text-body-sm" />
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-white/10 flex flex-col gap-3">
            <p className="font-headline text-title-md">Bottom CTA Banner</p>
            <input type="text" placeholder="Banner Title" value={cta.title || ''} onChange={(e) => update({ cta_banner: { ...cta, title: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />
            <textarea rows={2} placeholder="Banner Subtitle" value={cta.subtitle || ''} onChange={(e) => update({ cta_banner: { ...cta, subtitle: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />
            <input type="text" placeholder="Button Text" value={cta.button_text || ''} onChange={(e) => update({ cta_banner: { ...cta, button_text: e.target.value } })} className="glass-input px-3.5 py-2 text-body-sm" />
          </div>
        </div>
      )}
    </div>
  );
}

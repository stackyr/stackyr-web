import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Mail,
  Check,
  Trash2,
  RefreshCw,
  Loader2,
  X,
  Send,
  Paperclip,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase, invokeSendEmail } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';

const ALLOWED_REPLY_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];
const MAX_REPLY_FILES = 5;
const MAX_TOTAL_BYTES = 5 * 1024 * 1024; // 5 MB raw (~6.7 MB base64)

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const base64 = str.includes('base64,') ? str.split('base64,')[1] : str;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminMessages() {
  const { settings } = useSiteConfig();
  const notify = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // In-app reply composer state
  const [replyTarget, setReplyTarget] = useState(null);
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replyFiles, setReplyFiles] = useState([]); // { name, size, contentType, content }
  const [sendingReply, setSendingReply] = useState(false);

  const loadMessages = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    setMessages(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadMessages();
    if (!supabase) return;
    const channel = supabase
      .channel('admin-messages-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contact_messages' },
        () => loadMessages()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const toggleRead = async (msg) => {
    const nextVal = !msg.is_read;
    const { error } = await supabase.from('contact_messages').update({ is_read: nextVal }).eq('id', msg.id);
    if (error) {
      notify.error(error.message || 'Failed to update message.');
      return;
    }
    notify.success(nextVal ? 'Marked as read.' : 'Marked as unread.');
    loadMessages();
  };

  const handleDelete = async (msg) => {
    if (!window.confirm(`Delete message from ${msg.name}?`)) return;
    const tid = notify.loading('Deleting message...');
    const { error } = await supabase.from('contact_messages').delete().eq('id', msg.id);
    if (error) {
      notify.update(tid, 'error', error.message || 'Failed to delete message.');
      return;
    }
    notify.update(tid, 'success', `Deleted message from ${msg.name}.`);
    loadMessages();
  };

  const openReply = (msg) => {
    setReplyTarget(msg);
    setReplySubject(`Re: Your inquiry — ${settings?.site_name || 'STACKYR Web'}`);
    setReplyBody('');
    setReplyFiles([]);
  };

  const closeReply = () => {
    if (sendingReply) return;
    setReplyTarget(null);
    setReplyBody('');
    setReplyFiles([]);
  };

  const handleAddFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const currentTotal = replyFiles.reduce((sum, f) => sum + f.size, 0);
    let addedSize = 0;
    const next = [...replyFiles];

    for (const file of incoming) {
      if (next.length >= MAX_REPLY_FILES) {
        notify.error(`Maximum ${MAX_REPLY_FILES} attachments per reply.`);
        break;
      }
      const mime = String(file.type || '').toLowerCase();
      if (!ALLOWED_REPLY_TYPES.includes(mime)) {
        notify.error(`Unsupported file: ${file.name}. Attach PDF or image files (PNG, JPG, WebP, GIF).`);
        continue;
      }
      if (currentTotal + addedSize + file.size > MAX_TOTAL_BYTES) {
        notify.error('Total attachment size cannot exceed 5 MB.');
        break;
      }
      try {
        const base64 = await readFileAsBase64(file);
        next.push({
          name: file.name,
          size: file.size,
          contentType: mime,
          content: base64,
        });
        addedSize += file.size;
      } catch (err) {
        notify.error(err?.message || `Could not read ${file.name}.`);
      }
    }
    setReplyFiles(next);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    const cleanBody = replyBody.trim();
    if (!cleanBody) {
      notify.error('Please write your reply message.');
      return;
    }

    setSendingReply(true);
    const tid = notify.loading(`Sending email reply to ${replyTarget.email}...`);
    try {
      const res = await invokeSendEmail('contact_reply', {
        to_email: replyTarget.email,
        to_name: replyTarget.name,
        subject: replySubject.trim() || `Re: Your inquiry — ${settings?.site_name || 'STACKYR Web'}`,
        message: cleanBody,
        original_message: replyTarget.message,
        attachments: replyFiles.map((f) => ({
          filename: f.name,
          contentType: f.contentType,
          content: f.content,
        })),
      });

      if (res?.skipped) {
        notify.update(tid, 'info', 'Configure GMAIL_USER & GMAIL_APP_PASSWORD secrets in Supabase to send emails.');
        return;
      }
      if (!res?.ok) {
        throw new Error(typeof res?.error === 'string' ? res.error : 'Failed to send reply via send-email Edge Function.');
      }

      if (!replyTarget.is_read && supabase) {
        await supabase.from('contact_messages').update({ is_read: true }).eq('id', replyTarget.id);
      }

      notify.update(
        tid,
        'success',
        `Reply sent${replyFiles.length ? ` with ${replyFiles.length} attachment${replyFiles.length > 1 ? 's' : ''}` : ''} to ${replyTarget.email}!`
      );
      setReplyTarget(null);
      setReplyBody('');
      setReplyFiles([]);
      loadMessages();
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Unable to send reply.');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Contact <span className="text-liquid-gradient">Inbox</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Realtime messages submitted from the public Contact page. Reply directly with photos or PDFs.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMessages}
          className="cut-badge btn-glass inline-flex items-center gap-2 px-4 py-2 font-label text-label-md cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-orange-600 dark:text-orange-400" />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <WaterCard interactive={false} className="p-12 items-center justify-center gap-2 text-light-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          <span>Loading messages...</span>
        </WaterCard>
      ) : messages.length === 0 ? (
        <WaterCard interactive={false} className="p-12 text-center text-light-on-surface-variant">
          No contact messages yet.
        </WaterCard>
      ) : (
        <div className="flex flex-col gap-4">
          {messages.map((msg) => (
            <WaterCard
              key={msg.id}
              className={`p-5 sm:p-6 gap-3 ${!msg.is_read ? 'ring-1 ring-orange-400/60' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-headline text-title-md text-light-on-surface dark:text-white">
                      {msg.name}
                    </h3>
                    {!msg.is_read && (
                      <span className="cut-badge btn-liquid px-2.5 py-0.5 font-label text-[11px]">
                        New
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 break-all">
                    {msg.email} {msg.phone ? `• ${msg.phone}` : ''} •{' '}
                    {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRead(msg)}
                    className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm text-orange-600 dark:text-orange-300 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{msg.is_read ? 'Mark Unread' : 'Mark Read'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openReply(msg)}
                    className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg)}
                    className="cut-badge p-2 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                    aria-label="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="font-body text-body-md text-light-on-surface dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                {msg.message}
              </p>
            </WaterCard>
          ))}
        </div>
      )}

      {/* IN-APP REPLY COMPOSER MODAL (Supports Photo & PDF Attachments) */}
      <AnimatePresence>
        {replyTarget && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeReply}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSendReply}
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-xl max-h-[90dvh] rounded-[26px] bg-[var(--card)] border border-[var(--line)] overflow-hidden flex flex-col shadow-[0_32px_80px_-24px_rgba(0,0,0,0.8)]"
            >
              {/* Pinned Header */}
              <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3 bg-[var(--bg-elev)]">
                <div className="min-w-0">
                  <h2 className="font-serif text-[22px] leading-tight text-[var(--text)] truncate">
                    Reply to {replyTarget.name}
                  </h2>
                  <p className="font-mono text-[11.5px] text-[var(--muted)] truncate">
                    To: {replyTarget.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeReply}
                  aria-label="Close reply composer"
                  className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card)] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-4">
                <div className="rounded-xl border-l-2 border-[#ff5a00] bg-[var(--bg-elev)] px-3.5 py-2.5 text-[12.5px] text-[var(--muted)]">
                  <p className="font-semibold text-[var(--text)] mb-0.5">Original message:</p>
                  <p className="line-clamp-3 whitespace-pre-wrap">{replyTarget.message}</p>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Subject</span>
                  <input
                    type="text"
                    required
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    className="glass-input px-4 py-2.5 text-[14px]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm">Your Reply Message *</span>
                  <textarea
                    rows={5}
                    required
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write your reply directly here — it will be emailed straight from your studio Gmail..."
                    className="glass-input px-4 py-3 text-[14px] resize-y"
                  />
                </label>

                {/* Photo & PDF Attachments */}
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-sm">
                      Attachments (Photos / PDF · Max 5 MB)
                    </span>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-elev)] text-[12.5px] font-medium text-[#ff8a3d] hover:border-[#ff5a00]/60 cursor-pointer transition-colors">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Attach Photo / PDF</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          handleAddFiles(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {replyFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {replyFiles.map((f, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff5a00]/10 border border-[#ff5a00]/30 text-[12px] text-[var(--text)]"
                        >
                          {f.contentType === 'application/pdf' ? (
                            <FileText className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-[#ff8a3d] shrink-0" />
                          )}
                          <span className="max-w-[160px] truncate">{f.name}</span>
                          <span className="font-mono text-[10.5px] text-[var(--dim)]">
                            ({formatBytes(f.size)})
                          </span>
                          <button
                            type="button"
                            onClick={() => setReplyFiles((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[var(--muted)] hover:text-rose-400 cursor-pointer"
                            aria-label={`Remove ${f.name}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="shrink-0 grid grid-cols-2 gap-2.5 px-5 sm:px-6 py-4 border-t border-[var(--line)] bg-[var(--card)]">
                <button
                  type="button"
                  disabled={sendingReply}
                  onClick={closeReply}
                  className="p-btn py-2.5"
                >
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={sendingReply || !replyBody.trim()}
                  className="p-btn p-btn-primary py-2.5 disabled:opacity-60"
                >
                  {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{sendingReply ? 'Sending...' : 'Send Reply'}</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

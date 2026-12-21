import React, { useEffect, useState } from 'react';
import { Mail, Check, Trash2, RefreshCw, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';

export function AdminMessages() {
  const notify = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-white">
            Contact <span className="text-liquid-gradient">Inbox</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Realtime messages submitted from the public Contact page.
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
              className={`p-6 gap-3 ${!msg.is_read ? 'ring-1 ring-orange-400/60' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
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
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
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
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent('Re: Your inquiry')}`}
                    className="cut-badge btn-liquid inline-flex items-center gap-1.5 px-3.5 py-1.5 font-label text-label-sm"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </a>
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
    </div>
  );
}

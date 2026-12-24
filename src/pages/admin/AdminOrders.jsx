import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  X,
  Download,
  Send,
  MessageCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  FileText,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { supabase, invokeSendEmail } from '../../lib/supabase';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';
import { QuotationBuilder } from '../../components/admin/QuotationBuilder';
import {
  buildDefaultQuotation,
  computeQuotationTotals,
  formatDisplayMoney,
  generateQuotationPdfAsync,
  getOrderCurrency,
  getOrderExchangeRate,
} from '../../lib/quotationPdf';

const STATUSES = ['All', 'Received', 'Reviewing', 'Approved', 'In Progress', 'Testing', 'Delivered', 'Cancelled'];

const STATUS_BADGE = {
  Received: 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Reviewing: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  'In Progress': 'bg-orange-500/15 text-orange-700 dark:text-orange-200 border-orange-500/25',
  Testing: 'bg-violet-500/15 text-violet-700 dark:text-violet-200 border-violet-500/25',
  Delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-500/25',
  Cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-500/25',
};

export function AdminOrders() {
  const { settings } = useSiteConfig();
  const { rate: liveRate } = useCurrency();
  const notify = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [editStatus, setEditStatus] = useState('Received');
  const [editQuote, setEditQuote] = useState('');
  const [editAdminMessage, setEditAdminMessage] = useState('');
  const [editInternalNotes, setEditInternalNotes] = useState('');
  const [sendEmailFlag, setSendEmailFlag] = useState(true);
  const [attachPdfFlag, setAttachPdfFlag] = useState(false);
  const [quotationDraft, setQuotationDraft] = useState(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [waSharing, setWaSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadOrders = async () => {
    if (!supabase) return;
    try {
      await supabase.rpc('auto_cancel_expired_quotations');
    } catch {
      // Ignore gracefully if RPC hasn't been migrated yet
    }
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setErrorMsg(error.message);
    } else {
      setOrders(data || []);
      const paramId = searchParams.get('selected');
      if (paramId && !selectedOrder) {
        const found = (data || []).find((o) => o.id === paramId);
        if (found) openDrawer(found);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
    if (!supabase) return;

    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => loadOrders()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const openDrawer = (order) => {
    setSelectedOrder(order);
    setEditStatus(order.status || 'Received');
    setEditQuote(order.quote_amount !== null && order.quote_amount !== undefined ? String(order.quote_amount) : '');
    setEditAdminMessage(order.admin_message || '');
    setEditInternalNotes(order.internal_notes || '');
    setQuotationDraft(order.quotation_data || null);
    setAttachPdfFlag(Boolean(order.quotation_data));
    setSendEmailFlag(true);
    setToast('');
    setErrorMsg('');
  };

  const closeDrawer = () => {
    setSelectedOrder(null);
    if (searchParams.has('selected')) {
      searchParams.delete('selected');
      setSearchParams(searchParams);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'All' || o.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.order_code?.toLowerCase().includes(q) ||
        o.client_name?.toLowerCase().includes(q) ||
        o.client_email?.toLowerCase().includes(q) ||
        o.service_slug?.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, search]);

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !supabase) return;
    setSaving(true);
    setErrorMsg('');
    setToast('');
    const tid = notify.loading(`Updating ${selectedOrder.order_code}...`);

    try {
      const prevHistory = Array.isArray(selectedOrder.status_history)
        ? selectedOrder.status_history
        : [];
      const statusChanged = editStatus !== selectedOrder.status;
      const nextHistory = statusChanged
        ? [
            ...prevHistory,
            {
              status: editStatus,
              note: editAdminMessage || `Status updated to ${editStatus}`,
              timestamp: new Date().toISOString(),
            },
          ]
        : prevHistory;

      const parsedQuote = editQuote.trim() === '' ? null : Number(editQuote);
      const activeQuotation =
        quotationDraft ||
        (attachPdfFlag ? buildDefaultQuotation(selectedOrder, null, settings, liveRate) : null);
      const resolvedCurrency = activeQuotation?.currency || getOrderCurrency(selectedOrder);

      let pdfResult = null;
      let uploadedPdfPath = selectedOrder.quotation_pdf_path || '';
      let signedPdfUrl = '';

      if (activeQuotation && (attachPdfFlag || quotationDraft)) {
        pdfResult = await generateQuotationPdfAsync({
          order: { ...selectedOrder, quote_amount: parsedQuote },
          quotation: activeQuotation,
          settings,
        });
        // Try uploading PDF to order-attachments for signed backup link
        try {
          const path = `quotations/${selectedOrder.order_code}-${Date.now()}.pdf`;
          const { error: upErr } = await supabase.storage
            .from('order-attachments')
            .upload(path, pdfResult.blob, { contentType: 'application/pdf', upsert: true });
          if (!upErr) {
            uploadedPdfPath = path;
            const { data: sData } = await supabase.storage
              .from('order-attachments')
              .createSignedUrl(path, 60 * 60 * 24 * 7);
            signedPdfUrl = sData?.signedUrl || '';
          }
        } catch {
          // Non-fatal: email still receives direct base64 PDF attachment
        }
      }

      const sendingQuoteNow = Boolean(attachPdfFlag && pdfResult && sendEmailFlag);
      const sentAtIso = sendingQuoteNow ? new Date().toISOString() : selectedOrder.quotation_sent_at || null;
      const expiresAtIso = sendingQuoteNow && !selectedOrder.client_signed_at
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : selectedOrder.quotation_expires_at || null;

      const fullPayload = {
        status: editStatus,
        status_history: nextHistory,
        quote_amount: parsedQuote,
        admin_message: editAdminMessage,
        internal_notes: editInternalNotes,
        ...(quotationDraft ? { quotation_data: quotationDraft } : {}),
        ...(uploadedPdfPath ? { quotation_pdf_path: uploadedPdfPath } : {}),
        ...(sentAtIso ? { quotation_sent_at: sentAtIso } : {}),
        ...(expiresAtIso ? { quotation_expires_at: expiresAtIso } : {}),
      };

      let { data: updated, error } = await supabase
        .from('orders')
        .update(fullPayload)
        .eq('id', selectedOrder.id)
        .select()
        .single();

      // Graceful fallback if quotation columns haven't been migrated yet
      if (
        error &&
        (error.message?.includes('quotation_') || error.message?.includes('client_signed_at'))
      ) {
        const coreRetry = await supabase
          .from('orders')
          .update({
            status: editStatus,
            status_history: nextHistory,
            quote_amount: parsedQuote,
            admin_message: editAdminMessage,
            internal_notes: editInternalNotes,
          })
          .eq('id', selectedOrder.id)
          .select()
          .single();
        updated = coreRetry.data;
        error = coreRetry.error;
      }

      if (error) throw error;

      let emailStatus = '';
      let emailErrorDetail = '';
      if (sendEmailFlag) {
        const emailPayload = {
          order_code: updated.order_code,
          client_name: updated.client_name,
          client_email: updated.client_email,
          status: updated.status,
          quote_amount: updated.quote_amount,
          quote_currency: resolvedCurrency,
          admin_message: updated.admin_message,
          ...(attachPdfFlag && pdfResult
            ? {
                quotation_pdf_filename: pdfResult.filename,
                quotation_pdf_base64: pdfResult.base64,
                quotation_pdf_url: signedPdfUrl,
              }
            : {}),
        };
        const emailRes = await invokeSendEmail('order_updated', emailPayload);
        if (emailRes?.skipped) {
          emailStatus = 'skipped';
        } else if (emailRes?.ok) {
          emailStatus = 'sent';
        } else {
          emailStatus = 'failed';
          emailErrorDetail =
            typeof emailRes?.error === 'string'
              ? emailRes.error
              : 'check send-email Edge Function & secrets.';
          setErrorMsg(`Email error: ${emailErrorDetail}`);
        }
      }

      setSelectedOrder({ ...updated, quotation_data: quotationDraft || updated.quotation_data });
      const pdfTag = attachPdfFlag && pdfResult ? ' with PDF quotation' : '';
      const msg =
        emailStatus === 'sent'
          ? `Order ${updated.order_code} updated & emailed${pdfTag} to ${updated.client_email}.`
          : emailStatus === 'skipped'
            ? `Order ${updated.order_code} saved (add GMAIL_USER & GMAIL_APP_PASSWORD secrets in Supabase).`
            : emailStatus === 'failed'
              ? `Order ${updated.order_code} saved, email failed: ${emailErrorDetail}`
              : `Order ${updated.order_code} updated.`;
      setToast(msg);
      notify.update(tid, emailStatus === 'failed' || emailStatus === 'skipped' ? 'info' : 'success', msg);
      await loadOrders();
    } catch (err) {
      const msg = err?.message || 'Failed to update order.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadAttachment = async (attachment) => {
    if (!supabase || !attachment?.path) return;
    const tid = notify.loading(`Opening ${attachment.name || 'file'}...`);
    const { data, error } = await supabase.storage
      .from('order-attachments')
      .createSignedUrl(attachment.path, 300);
    if (error) {
      setErrorMsg(error.message);
      notify.update(tid, 'error', error.message || 'Unable to generate download link.');
      return;
    }
    if (data?.signedUrl) {
      notify.update(tid, 'success', 'Download link ready.');
      window.open(data.signedUrl, '_blank', 'noreferrer');
    } else {
      notify.dismiss(tid);
    }
  };

  const handleShareWhatsAppPdf = async (order, qDataOverride = null) => {
    setWaSharing(true);
    const tid = notify.loading('Preparing quotation PDF for WhatsApp...');
    try {
      const qData =
        qDataOverride ||
        quotationDraft ||
        buildDefaultQuotation(order, null, settings, liveRate);
      const totals = computeQuotationTotals(qData);
      const { doc, blob, filename } = await generateQuotationPdfAsync({
        order,
        quotation: qData,
        settings,
      });

      const rawPhone = (order.client_phone || settings?.whatsapp || '').replace(/[^\d]/g, '');
      const totalStr = formatDisplayMoney(totals.total, qData.currency || getOrderCurrency(order));
      const trackUrl = `${window.location.origin}/track?code=${encodeURIComponent(order.order_code)}&email=${encodeURIComponent(order.client_email)}`;

      // Mobile / supported browsers: native PDF file share directly into WhatsApp!
      const pdfFile = new File([blob], filename, { type: 'application/pdf' });
      const baseText = `Hi ${order.client_name}, here is your official quotation (${qData.quote_number}) from ${settings?.site_name || 'STACKYR Web'} for order ${order.order_code}.\nStatus: ${editStatus}\nGrand Total: ${totalStr}${editAdminMessage ? `\nNote: ${editAdminMessage}` : ''}\nTrack live: ${trackUrl}`;

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        notify.dismiss(tid);
        await navigator.share({
          title: `Quotation ${qData.quote_number}`,
          text: baseText,
          files: [pdfFile],
        });
        notify.success('Shared quotation PDF!');
        return;
      }

      // Desktop fallback: upload to Supabase Storage for a 7-day signed PDF link + auto-download local PDF + open WhatsApp
      let downloadLine = '';
      if (supabase) {
        try {
          const path = `quotations/${order.order_code}-${Date.now()}.pdf`;
          const { error: upErr } = await supabase.storage
            .from('order-attachments')
            .upload(path, blob, { contentType: 'application/pdf', upsert: true });
          if (!upErr) {
            const { data: sData } = await supabase.storage
              .from('order-attachments')
              .createSignedUrl(path, 60 * 60 * 24 * 7);
            if (sData?.signedUrl) {
              downloadLine = `\nDownload Quotation PDF: ${sData.signedUrl}`;
            }
          }
        } catch {
          // Still download locally and open WhatsApp
        }
      }

      doc.save(filename);
      const url = `https://wa.me/${rawPhone}?text=${encodeURIComponent(`${baseText}${downloadLine}`)}`;
      window.open(url, '_blank', 'noreferrer');
      notify.update(
        tid,
        'success',
        downloadLine
          ? `PDF downloaded & WhatsApp opened with direct PDF link!`
          : `PDF downloaded (${filename}) — attach it in the opened WhatsApp chat.`
      );
    } catch (err) {
      if (err?.name === 'AbortError') {
        notify.dismiss(tid);
      } else {
        notify.update(tid, 'error', err?.message || 'Unable to prepare WhatsApp PDF share.');
      }
    } finally {
      setWaSharing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    const tid = notify.loading(`Deleting ${deleteTarget.order_code}...`);
    try {
      // Best-effort cleanup of uploaded attachments & quotation PDF in storage
      const pathsToRemove = [];
      if (Array.isArray(deleteTarget.attachments)) {
        deleteTarget.attachments.forEach((att) => {
          if (att?.path) pathsToRemove.push(att.path);
        });
      }
      if (deleteTarget.quotation_pdf_path) {
        pathsToRemove.push(deleteTarget.quotation_pdf_path);
      }
      if (pathsToRemove.length > 0) {
        try {
          await supabase.storage.from('order-attachments').remove(pathsToRemove);
        } catch {
          // Non-fatal: still delete database row
        }
      }

      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;

      const deletedCode = deleteTarget.order_code;
      const deletedId = deleteTarget.id;
      setOrders((prev) => prev.filter((o) => o.id !== deletedId));
      if (selectedOrder?.id === deletedId) {
        closeDrawer();
      }
      setDeleteTarget(null);
      notify.update(tid, 'success', `Order ${deletedCode} deleted permanently.`);
    } catch (err) {
      const msg = err?.message || 'Failed to delete order.';
      setErrorMsg(msg);
      notify.update(tid, 'error', msg);
    } finally {
      setDeleting(false);
    }
  };

  const openWhatsAppClient = (order) => {
    const rawPhone = (order.client_phone || settings?.whatsapp || '').replace(/[^\d]/g, '');
    const orderCurr = quotationDraft?.currency || getOrderCurrency(order);
    const quoteText = editQuote
      ? `\nConfirmed Quote: ${formatDisplayMoney(Number(editQuote), orderCurr)}`
      : '';
    const msgText = editAdminMessage ? `\nUpdate: ${editAdminMessage}` : '';
    const text = `Hi ${order.client_name}, here is an update on your ${settings?.site_name || 'STACKYR Web'} order ${order.order_code} (Status: ${editStatus}).${quoteText}${msgText}\nTrack live: ${window.location.origin}/track?code=${encodeURIComponent(order.order_code)}&email=${encodeURIComponent(order.client_email)}`;
    const url = `https://wa.me/${rawPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noreferrer');
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif font-normal text-[30px] sm:text-[36px] leading-[1.1] text-[var(--text)]">
            Orders &amp; <span className="text-[#ff5a00]">Leads</span>
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[var(--muted)] mt-1">
            Live Realtime queue of project briefs, quotes, client messages, and attachments.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="p-btn py-2 px-4 text-[13.5px] w-fit shrink-0"
        >
          <RefreshCw className="w-4 h-4 text-[#ff5a00]" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search & Horizontal Swipeable Status Filter Pills */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 w-full min-w-0">
        <div className="relative w-full xl:max-w-md">
          <Search className="w-4 h-4 text-[var(--dim)] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, client name, email..."
            className="glass-input rounded-full w-full pl-11 pr-4 py-2.5 text-[14px]"
          />
        </div>

        <div className="w-full xl:w-auto max-w-full overflow-x-auto no-scrollbar -mx-1 px-1">
          <div className="inline-flex flex-nowrap gap-1 p-1.5 rounded-2xl xl:rounded-full bg-[var(--card)] border border-[var(--line)] min-w-max">
            {STATUSES.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`relative px-3.5 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'text-[#140800] font-semibold' : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-order-status"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00]"
                    />
                  )}
                  <span className="relative z-[1]">{st}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Orders List — Stacked Touch Cards on Mobile, Table on Desktop */}
      <WaterCard variant="lg" interactive={false} className="p-4 sm:p-5">
        {loading ? (
          <div className="py-12 text-center text-[var(--muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#ff5a00]" />
            <span>Loading orders...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-12 text-center text-[var(--muted)]">No matching orders found.</div>
        ) : (
          <>
            {/* Mobile Order Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openDrawer(order)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openDrawer(order);
                    }
                  }}
                  className="w-full text-left rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-2.5 active:scale-[0.99] transition-transform cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-[#ff5a00] whitespace-nowrap">
                      {order.order_code}
                    </span>
                    <span className={`cut-badge inline-block px-2.5 py-0.5 border text-[11px] font-semibold whitespace-nowrap ${STATUS_BADGE[order.status] || 'bg-orange-500/10 text-orange-600 border-orange-500/25'}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-[15px] text-[var(--text)] truncate">
                      {order.client_name}
                    </div>
                    <div className="text-[12.5px] text-[var(--muted)] truncate">
                      {order.client_email}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--line)] text-[12.5px]">
                    <span className="capitalize text-[var(--muted)] truncate">
                      {(order.service_slug || 'Custom').replace(/-/g, ' ')}
                    </span>
                    <span className="font-mono font-semibold text-[var(--text)] shrink-0">
                      {order.quote_amount !== null && order.quote_amount !== undefined
                        ? formatDisplayMoney(order.quote_amount, getOrderCurrency(order))
                        : order.budget || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-[var(--dim)] font-mono">
                    <span>{new Date(order.created_at).toLocaleDateString()}</span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(order);
                        }}
                        aria-label={`Delete order ${order.order_code}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 font-sans font-semibold text-[11px] hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                      <span className="text-[#ff8a3d] font-sans font-semibold">Manage →</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line)] font-label text-label-sm text-[var(--muted)]">
                    <th className="py-3 pr-4">Order ID</th>
                    <th className="py-3 pr-4">Client</th>
                    <th className="py-3 pr-4">Service</th>
                    <th className="py-3 pr-4">Est. / Quote</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4 text-right">Submitted</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] font-body text-body-sm">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => openDrawer(order)}
                      className="cursor-pointer hover:bg-[#ff5a00]/5 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono font-semibold text-[#ff5a00] whitespace-nowrap">
                        {order.order_code}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-[var(--text)]">
                          {order.client_name}
                        </div>
                        <div className="text-[var(--muted)]">{order.client_email}</div>
                      </td>
                      <td className="py-3.5 pr-4 capitalize">{(order.service_slug || 'Custom').replace(/-/g, ' ')}</td>
                      <td className="py-3.5 pr-4 font-mono tabular-nums font-medium whitespace-nowrap">
                        {order.quote_amount !== null && order.quote_amount !== undefined
                          ? `${formatDisplayMoney(order.quote_amount, getOrderCurrency(order))} (Quote)`
                          : order.budget || '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={`cut-badge inline-block px-3 py-1 border font-label text-label-sm whitespace-nowrap ${STATUS_BADGE[order.status] || 'bg-orange-500/10 text-orange-600 border-orange-500/25'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono text-[var(--muted)] whitespace-nowrap">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(order);
                          }}
                          aria-label={`Delete order ${order.order_code}`}
                          title="Delete order"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </WaterCard>

      {/* Animated Slide-Over Waterdrop Glass Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-zinc-950/50 backdrop-blur-sm"
              onClick={closeDrawer}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="relative z-10 w-full max-w-2xl h-full glass-panel-lg rounded-none sm:rounded-l-[28px] p-4 sm:p-7 overflow-y-auto shadow-2xl flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-zinc-300/50 dark:border-white/10 pb-4">
                <div>
                  <span className="cut-badge inline-block px-3 py-1 bg-orange-500/10 border border-orange-500/25 font-mono text-label-md text-orange-600 dark:text-orange-300">
                    {selectedOrder.order_code}
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-white mt-2">
                    {selectedOrder.client_name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selectedOrder.client_email} {selectedOrder.client_phone ? `• ${selectedOrder.client_phone}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedOrder)}
                    className="cut-badge inline-flex items-center justify-center p-2 bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                    aria-label="Delete order"
                    title="Delete order"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="cut-badge btn-glass p-2 cursor-pointer"
                    aria-label="Close drawer"
                  >
                    <X className="w-5 h-5" />
                  </button>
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

              {/* Conversational Q&A Transcript */}
              <div className="rounded-[24px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10 p-5 flex flex-col gap-3">
                <h3 className="font-headline text-title-md">Conversational Q&amp;A Transcript</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">Service Slug</span>
                    <p className="font-medium capitalize">{(selectedOrder.service_slug || '—').replace(/-/g, ' ')}</p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">Target Budget / Timeline</span>
                    <p className="font-mono">{selectedOrder.budget || '—'} • {selectedOrder.timeline || '—'}</p>
                    <p className="font-mono text-[11.5px] text-orange-500 mt-0.5">
                      Currency: {getOrderCurrency(selectedOrder)} · Rate: 1 USD = ₹{getOrderExchangeRate(selectedOrder, liveRate).toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-2.5 mt-2">
                  {Object.entries(selectedOrder.answers || {}).map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-2xl bg-white/75 dark:bg-white/[0.05] border border-white/80 dark:border-white/10 px-4 py-2.5"
                    >
                      <span className="font-label text-[11px] uppercase tracking-wider text-orange-600 dark:text-orange-400">
                        {k.replace(/_/g, ' ')}
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface dark:text-white mt-0.5">
                        {Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v || '—')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attachments */}
              {Array.isArray(selectedOrder.attachments) && selectedOrder.attachments.length > 0 && (
                <div className="rounded-[24px] bg-white/60 dark:bg-white/[0.04] border border-white/75 dark:border-white/10 p-5 flex flex-col gap-3">
                  <h3 className="font-headline text-title-md">Client Attachments</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedOrder.attachments.map((att, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleDownloadAttachment(att)}
                        className="cut-badge btn-glass inline-flex items-center gap-2 px-4 py-2 text-orange-600 dark:text-orange-300 font-label text-label-sm cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{att.name || `Attachment ${idx + 1}`}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Action Form */}
              <form onSubmit={handleSaveOrder} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">Order Status</span>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="glass-input px-4 py-2.5"
                    >
                      {STATUSES.filter((s) => s !== 'All').map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md">
                      Confirmed Quote ({quotationDraft?.currency || getOrderCurrency(selectedOrder)})
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={editQuote}
                      onChange={(e) => setEditQuote(e.target.value)}
                      placeholder={(quotationDraft?.currency || getOrderCurrency(selectedOrder)) === 'INR' ? 'e.g. 150000' : 'e.g. 4800'}
                      className="glass-input px-4 py-2.5 font-mono"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Client-Visible Architect Message</span>
                  <textarea
                    rows={3}
                    value={editAdminMessage}
                    onChange={(e) => setEditAdminMessage(e.target.value)}
                    placeholder="Visible on the public Order Tracker and emailed to the client..."
                    className="glass-input px-4 py-2.5"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Internal Notes (Private)</span>
                  <textarea
                    rows={2}
                    value={editInternalNotes}
                    onChange={(e) => setEditInternalNotes(e.target.value)}
                    placeholder="Internal team notes, sprint assignments..."
                    className="glass-input px-4 py-2.5"
                  />
                </label>

                {/* Professional Quotation Builder Card */}
                <div className="rounded-2xl border border-[#ff5a00]/30 bg-[#ff5a00]/10 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#ff5a00] text-[#140800] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[var(--text)]">
                        {quotationDraft ? `Quotation Ready · ${quotationDraft.quote_number}` : 'Official PDF Quotation'}
                      </p>
                      <p className="font-mono text-[12px] text-[var(--muted)]">
                        {quotationDraft
                          ? `Grand Total: ${formatDisplayMoney(computeQuotationTotals(quotationDraft).total, quotationDraft.currency || getOrderCurrency(selectedOrder))} · ${quotationDraft.items?.length || 0} items`
                          : 'Build an itemized quote PDF with tax, discount & terms.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setBuilderOpen(true)}
                      className="p-btn p-btn-primary py-2 px-4 text-[13px]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{quotationDraft ? 'Edit Quotation' : 'Build Quotation'}</span>
                    </button>
                    {quotationDraft && (
                      <button
                        type="button"
                        onClick={async () => {
                          const { doc, filename } = await generateQuotationPdfAsync({
                            order: selectedOrder,
                            quotation: quotationDraft,
                            settings,
                          });
                          doc.save(filename);
                          notify.success(`Downloaded ${filename}`);
                        }}
                        className="p-btn py-2 px-3.5 text-[13px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendEmailFlag}
                      onChange={(e) => setSendEmailFlag(e.target.checked)}
                      className="w-4 h-4 rounded accent-orange-500"
                    />
                    <span className="font-label text-label-md">Send Email Notification to Client on Save</span>
                  </label>
                  {sendEmailFlag && (
                    <label className="inline-flex items-center gap-2.5 pl-6 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={attachPdfFlag}
                        onChange={(e) => setAttachPdfFlag(e.target.checked)}
                        className="w-4 h-4 rounded accent-orange-500"
                      />
                      <span className="text-[13px] text-[#ff8a3d] font-medium">
                        Attach Official Quotation PDF to Email
                      </span>
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="cut-btn btn-liquid inline-flex items-center justify-center gap-2 px-6 py-3 font-label text-label-md cursor-pointer w-full sm:w-auto"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Send className="w-4 h-4 shrink-0" />}
                    <span>Save &amp; Update Order</span>
                  </button>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={waSharing}
                      onClick={() => handleShareWhatsAppPdf(selectedOrder)}
                      className="cut-btn btn-glass inline-flex items-center justify-center gap-2 px-4 py-3 text-emerald-600 dark:text-emerald-400 font-label text-[13px] cursor-pointer disabled:opacity-60 w-full sm:w-auto"
                    >
                      {waSharing ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <MessageCircle className="w-4 h-4 shrink-0" />}
                      <span>WhatsApp PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openWhatsAppClient(selectedOrder)}
                      className="cut-btn btn-glass inline-flex items-center justify-center gap-2 px-4 py-3 text-[var(--muted)] font-label text-[13px] cursor-pointer w-full sm:w-auto"
                    >
                      <span>Text Only</span>
                    </button>
                  </div>
                </div>

                <div className="mt-2 pt-4 border-t border-rose-500/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-rose-400">Danger Zone</p>
                    <p className="text-[11.5px] text-[var(--dim)]">
                      Permanently remove this order and its stored files.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedOrder)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[12.5px] font-semibold hover:bg-rose-500/20 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Order</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Order Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deleting && setDeleteTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.18 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-order-title"
              className="relative z-10 w-full max-w-md rounded-[24px] bg-[var(--card)] border border-rose-500/35 p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h3 id="delete-order-title" className="font-serif text-[22px] leading-tight text-[var(--text)]">
                    Delete Order?
                  </h3>
                  <p className="text-[13px] text-[var(--muted)] mt-1 leading-relaxed">
                    Are you sure you want to permanently delete{' '}
                    <span className="font-mono font-semibold text-[#ff8a3d]">{deleteTarget.order_code}</span>{' '}
                    ({deleteTarget.client_name})? This will also remove any attached files and quotation PDFs.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="p-btn px-5 py-2.5 text-[13.5px] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[13.5px] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  <span>{deleting ? 'Deleting...' : 'Delete Permanently'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Quotation Builder Modal */}
      <AnimatePresence>
        {builderOpen && selectedOrder && (
          <QuotationBuilder
            order={selectedOrder}
            initialQuotation={quotationDraft}
            settings={settings}
            onClose={() => setBuilderOpen(false)}
            onSaveQuotation={(cleaned, totals) => {
              setQuotationDraft(cleaned);
              setEditQuote(String(Math.round(totals.total * 100) / 100));
              setAttachPdfFlag(true);
              setSendEmailFlag(true);
              setBuilderOpen(false);
              notify.success('Quotation applied! Click "Save & Update Order" to persist & email PDF.');
            }}
            onShareWhatsAppPdf={(qDraft) => handleShareWhatsAppPdf(selectedOrder, qDraft)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

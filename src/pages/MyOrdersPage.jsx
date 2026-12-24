import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, Plus, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDisplayMoney, getOrderCurrency } from '../lib/quotationPdf';
import { WaterCard } from '../components/WaterCard';
import { ClientQuotationSign } from '../components/ClientQuotationSign';

const STATUS_STYLE = {
  Received: 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Reviewing: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  'In Progress': 'bg-orange-500/15 text-orange-700 dark:text-orange-200 border-orange-500/25',
  Testing: 'bg-violet-500/15 text-violet-700 dark:text-violet-200 border-violet-500/25',
  Delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-500/25',
  Cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-500/25',
};

export function MyOrdersPage() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase || !user) {
        setLoading(false);
        return;
      }
      try {
        await supabase.rpc('auto_cancel_expired_quotations');
      } catch {
        // Ignore if RPC not migrated yet
      }
      let { data, error } = await supabase
        .from('orders')
        .select('id, order_code, service_slug, client_name, client_email, answers, budget, timeline, status, quote_amount, quotation_data, quotation_expires_at, client_signed_at, admin_message, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) {
        const fallback = await supabase
          .from('orders')
          .select('id, order_code, service_slug, client_name, client_email, answers, budget, timeline, status, quote_amount, admin_message, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        data = fallback.data;
      }
      if (active) {
        setOrders(data || []);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="cut-badge inline-block px-3.5 py-1 bg-orange-500/10 border border-orange-500/25 font-label text-label-sm text-orange-600 dark:text-orange-300 mb-2">
            Client Workspace
          </span>
          <h1 className="font-headline text-display-md-mobile md:text-headline-lg text-light-on-surface dark:text-white break-words">
            Welcome back, <span className="text-liquid-gradient break-all sm:break-normal">{profile?.full_name || user?.email}</span>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            All project orders linked to your account appear below with live status updates.
          </p>
        </div>

        <Link
          to="/order"
          className="cut-btn btn-liquid w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 font-label text-label-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project Brief</span>
        </Link>
      </div>

      {loading ? (
        <WaterCard interactive={false} className="p-14 items-center justify-center gap-3 text-light-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          <span>Loading your orders...</span>
        </WaterCard>
      ) : orders.length === 0 ? (
        <WaterCard variant="lg" interactive={false} className="p-12 text-center items-center gap-4">
          <div className="drop-orb w-14 h-14 flex items-center justify-center text-orange-600 dark:text-orange-300">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="font-headline text-headline-sm">No Orders Yet</h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            Ready to build a website, online store, or SaaS app? Start a 2-minute guided brief in our AI Order Studio.
          </p>
          <Link to="/order" className="cut-btn btn-liquid inline-flex items-center gap-2 px-6 py-3 font-label text-label-md">
            <span>Start Your First Project</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </WaterCard>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {orders.map((order) => (
            <WaterCard key={order.id} as="article" className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="cut-badge px-3 py-1 bg-orange-500/10 border border-orange-500/25 font-mono text-label-md text-orange-600 dark:text-orange-300">
                      {order.order_code}
                    </span>
                    <span className={`cut-badge px-3 py-1 border font-label text-label-sm ${STATUS_STYLE[order.status] || 'bg-orange-500/10 text-orange-600 border-orange-500/25'}`}>
                      {order.status}
                    </span>
                    <span className="font-mono text-body-sm text-light-on-surface-variant">
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white capitalize">
                    {(order.service_slug || 'Custom Digital Product').replace(/-/g, ' ')}
                  </h2>

                  {order.admin_message && (
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
                      Architect update: “{order.admin_message}”
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-left md:text-right">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {order.quote_amount !== null && order.quote_amount !== undefined ? 'Confirmed Quote' : 'Target Budget'}
                    </span>
                    <p className="font-mono text-title-lg font-semibold text-liquid-gradient tabular-nums">
                      {order.quote_amount !== null && order.quote_amount !== undefined
                        ? formatDisplayMoney(order.quote_amount, getOrderCurrency(order))
                        : order.budget || 'Pending'}
                    </p>
                  </div>

                  <Link
                    to={`/track?code=${encodeURIComponent(order.order_code)}&email=${encodeURIComponent(order.client_email)}`}
                    className="cut-btn btn-glass w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-orange-600 dark:text-orange-300 font-label text-label-md"
                  >
                    <span>Inspect Milestones</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {order.quotation_data && (
                <div className="pt-4 mt-4 border-t border-[var(--line)]">
                  <ClientQuotationSign
                    order={order}
                    email={order.client_email || user?.email}
                    onApproved={(updated) =>
                      setOrders((prev) =>
                        prev.map((row) => (row.id === order.id ? { ...row, ...updated } : row))
                      )
                    }
                  />
                </div>
              )}
            </WaterCard>
          ))}
        </div>
      )}
    </div>
  );
}

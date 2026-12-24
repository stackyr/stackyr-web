import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ClipboardList,
  Activity,
  FileQuestion,
  Inbox,
  ArrowRight,
  Loader2,
  Settings,
  Briefcase,
  MessageSquareCode,
  TrendingUp,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCurrency } from '../../context/CurrencyContext';
import {
  convertCurrencyAmount,
  formatDisplayMoney,
  getOrderCurrency,
  getOrderExchangeRate,
} from '../../lib/quotationPdf';
import { WaterCard } from '../../components/WaterCard';

const STATUS_STYLE = {
  Received: 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Reviewing: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  'In Progress': 'bg-orange-500/15 text-orange-700 dark:text-orange-200 border-orange-500/25',
  Testing: 'bg-violet-500/15 text-violet-700 dark:text-violet-200 border-violet-500/25',
  Delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-500/25',
  Cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-500/25',
};

const PIPELINE_KEYS = [
  { key: 'Received', color: 'from-zinc-400 to-zinc-500' },
  { key: 'Reviewing', color: 'from-orange-300 to-orange-400' },
  { key: 'Approved', color: 'from-emerald-400 to-emerald-500' },
  { key: 'In Progress', color: 'from-orange-500 to-orange-600' },
  { key: 'Testing', color: 'from-orange-400 to-orange-500' },
  { key: 'Delivered', color: 'from-emerald-500 to-emerald-600' },
];

export function AdminOverview() {
  const { currency, rate } = useCurrency();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [ordersRes, msgRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('is_read', false),
      ]);
      if (!active) return;
      setOrders(ordersRes.data || []);
      setUnreadMessages(msgRes.count || 0);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const totalOrders = orders.length;
  const activeProjects = orders.filter((o) =>
    ['Reviewing', 'Approved', 'In Progress', 'Testing'].includes(o.status)
  ).length;
  const pendingQuotes = orders.filter(
    (o) =>
      (o.quote_amount === null || o.quote_amount === undefined) &&
      !['Delivered', 'Cancelled'].includes(o.status)
  ).length;

  const totalQuoteValue = useMemo(() => {
    return orders.reduce((sum, o) => {
      const amt = Number(o.quote_amount);
      if (!amt) return sum;
      const oCurr = getOrderCurrency(o);
      const exRate = getOrderExchangeRate(o, rate);
      return sum + convertCurrencyAmount(amt, oCurr, currency, exRate);
    }, 0);
  }, [orders, currency, rate]);

  // Build 14-day orders sparkline data from live orders
  const activitySeries = useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const count = orders.filter((o) => String(o.created_at || '').slice(0, 10) === iso).length;
      days.push({
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        count,
      });
    }
    return days;
  }, [orders]);

  const maxCount = Math.max(1, ...activitySeries.map((d) => d.count));
  const chartW = 560;
  const chartH = 150;
  const padX = 12;
  const padY = 18;
  const points = activitySeries.map((d, i) => {
    const x = padX + (i / (activitySeries.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (d.count / maxCount) * (chartH - padY * 2);
    return { x, y, ...d };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartH - padY} L ${points[0].x} ${chartH - padY} Z`;

  const kpis = [
    {
      label: 'Total Orders',
      value: totalOrders,
      hint:
        totalQuoteValue > 0
          ? `${formatDisplayMoney(totalQuoteValue, currency)} quoted`
          : 'Live queue',
      icon: ClipboardList,
    },
    {
      label: 'Active Projects',
      value: activeProjects,
      hint: 'In review, build & QA',
      icon: Activity,
    },
    {
      label: 'Pending Quotes',
      value: pendingQuotes,
      hint: 'Awaiting architect quote',
      icon: FileQuestion,
    },
    {
      label: 'Unread Messages',
      value: unreadMessages,
      hint: 'From Contact page',
      icon: Inbox,
    },
  ];

  const quickActions = [
    { to: '/admin/settings', label: 'Branding & SEO', icon: Settings },
    { to: '/admin/services', label: 'Edit Services', icon: Briefcase },
    { to: '/admin/form-builder', label: 'Form Builder', icon: MessageSquareCode },
  ];

  return (
    <div className="flex flex-col gap-7 pb-10">
      {/* Header Banner */}
      <WaterCard variant="lg" interactive={false} className="p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="cut-badge inline-flex items-center gap-1.5 px-3 py-1 bg-orange-500/10 border border-orange-500/25 font-mono text-label-sm text-orange-600 dark:text-orange-300 mb-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Command Center</span>
            </span>
            <h1 className="font-serif font-normal text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.02em] text-[var(--text)]">
              Agency <span className="text-[#ff5a00]">Intelligence</span> Overview
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Live snapshot of client orders, revenue quotes, build pipeline, and inbox inquiries.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.to}
                  to={qa.to}
                  className="cut-badge btn-glass inline-flex items-center gap-2 px-4 py-2 font-label text-label-sm text-zinc-800 dark:text-slate-100"
                >
                  <Icon className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                  <span>{qa.label}</span>
                </Link>
              );
            })}
            <Link
              to="/admin/orders"
              className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2 font-label text-label-sm"
            >
              <span>Orders Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </WaterCard>

      {/* 4 Animated KPI Waterdrop Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
            >
              <WaterCard className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {kpi.label}
                    </p>
                    <p className="font-headline text-display-md-mobile font-bold text-light-on-surface dark:text-white mt-1.5 tabular-nums">
                      {loading ? '—' : kpi.value}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      {kpi.hint}
                    </p>
                  </div>
                  <div className="drop-orb w-11 h-11 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </WaterCard>
            </motion.div>
          );
        })}
      </div>

      {/* Live Charts Row: 14-Day Velocity Area Chart + Pipeline Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <WaterCard variant="lg" interactive={false} className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
                Order Velocity (14 Days)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Daily briefs received from AI Order Studio
              </p>
            </div>
            <span className="cut-badge px-3 py-1 bg-orange-500/10 border border-orange-500/20 font-mono text-label-sm text-orange-600 dark:text-orange-300 tabular-nums">
              {totalOrders} total
            </span>
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44" role="img" aria-label="14-day order velocity chart">
              <defs>
                <linearGradient id="hydroAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F97316" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hydroStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FB923C" />
                  <stop offset="100%" stopColor="#F97316" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((g) => (
                <line
                  key={g}
                  x1={padX}
                  x2={chartW - padX}
                  y1={padY + (1 - g) * (chartH - padY * 2)}
                  y2={padY + (1 - g) * (chartH - padY * 2)}
                  stroke="currentColor"
                  className="text-zinc-300/60 dark:text-white/10"
                  strokeDasharray="4 4"
                />
              ))}

              <path d={areaPath} fill="url(#hydroAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="url(#hydroStrokeGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={p.count > 0 ? 4.5 : 2.5}
                  className="fill-zinc-950 stroke-orange-400"
                  strokeWidth="2"
                >
                  <title>{`${p.label}: ${p.count} orders`}</title>
                </circle>
              ))}
            </svg>
            <div className="flex justify-between font-mono text-[11px] text-light-on-surface-variant px-2">
              <span>{activitySeries[0]?.label}</span>
              <span>{activitySeries[6]?.label}</span>
              <span>{activitySeries[13]?.label}</span>
            </div>
          </div>
        </WaterCard>

        <WaterCard variant="lg" interactive={false} className="lg:col-span-5 p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
              Build Pipeline
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Live order distribution by stage
            </p>
          </div>

          <div className="flex flex-col gap-3.5 mt-1">
            {PIPELINE_KEYS.map((stage) => {
              const count = orders.filter((o) => o.status === stage.key).length;
              const pct = totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;
              return (
                <div key={stage.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="font-label text-label-sm text-light-on-surface dark:text-slate-100">
                      {stage.key}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-zinc-200/70 dark:bg-white/[0.07] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full bg-gradient-to-r ${stage.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </WaterCard>
      </div>

      {/* Recent Orders Glass Table */}
      <WaterCard variant="lg" interactive={false} className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-white">
            Recent Orders
          </h2>
          <Link to="/admin/orders" className="font-label text-label-md text-orange-600 dark:text-orange-400 hover:underline">
            Open full queue
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-light-on-surface-variant">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            <span>Loading recent orders...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
            No orders submitted yet. Briefs from the AI Order Studio appear here in real time.
          </div>
        ) : (
          <>
            {/* Mobile Touch-Friendly Order Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {orders.slice(0, 8).map((order) => (
                <Link
                  key={order.id}
                  to={`/admin/orders?selected=${order.id}`}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-2.5 active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-[#ff5a00] whitespace-nowrap">
                      {order.order_code}
                    </span>
                    <span className={`cut-badge inline-block px-2.5 py-0.5 border text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[order.status] || 'bg-orange-500/10 text-orange-600 border-orange-500/25'}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[14.5px] text-[var(--text)] truncate">{order.client_name}</p>
                    <p className="text-[12.5px] text-[var(--muted)] truncate">{order.client_email}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)] text-[12.5px]">
                    <span className="capitalize text-[var(--muted)] truncate">
                      {(order.service_slug || 'Custom').replace(/-/g, ' ')}
                    </span>
                    <span className="font-mono font-semibold text-[var(--text)] shrink-0">
                      {order.quote_amount !== null && order.quote_amount !== undefined
                        ? formatDisplayMoney(order.quote_amount, getOrderCurrency(order))
                        : order.budget || '—'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-300/50 dark:border-white/10 font-label text-label-sm text-light-on-surface-variant">
                    <th className="py-3 pr-4">Order ID</th>
                    <th className="py-3 pr-4">Client</th>
                    <th className="py-3 pr-4">Service</th>
                    <th className="py-3 pr-4">Budget / Quote</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/50 dark:divide-white/[0.06] font-body text-body-sm">
                  {orders.slice(0, 8).map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-orange-500/[0.05] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono text-orange-600 dark:text-orange-400 font-semibold whitespace-nowrap">
                        <Link to={`/admin/orders?selected=${order.id}`} className="hover:underline">
                          {order.order_code}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-light-on-surface dark:text-white">{order.client_name}</div>
                        <div className="text-body-sm text-light-on-surface-variant">{order.client_email}</div>
                      </td>
                      <td className="py-3.5 pr-4 capitalize">
                        {(order.service_slug || 'Custom').replace(/-/g, ' ')}
                      </td>
                      <td className="py-3.5 pr-4 font-mono tabular-nums font-medium whitespace-nowrap">
                        {order.quote_amount !== null && order.quote_amount !== undefined
                          ? formatDisplayMoney(order.quote_amount, getOrderCurrency(order))
                          : order.budget || '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className={`cut-badge inline-block px-3 py-1 border font-label text-label-sm whitespace-nowrap ${STATUS_STYLE[order.status] || 'bg-orange-500/10 text-orange-600 border-orange-500/25'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-mono text-light-on-surface-variant whitespace-nowrap">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </WaterCard>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Check,
  Minus,
  Table2,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCurrency } from '../context/CurrencyContext';
import { PACKAGE_DEFAULTS, getServicePriceLabel } from '../lib/formDefaults';
import { DynamicIcon } from '../lib/icons';
import { WaterCard } from '../components/WaterCard';

const CATEGORY_LABELS = {
  all: 'All Web Packages',
  websites: 'Websites',
  ecommerce: 'E-Commerce',
  webapps: 'Web Apps / SaaS',
  cms: 'CMS & Portals',
  redesign: 'Redesign',
  design: 'UI/UX Design',
};

const COMPARE_FEATURES = [
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    check: (srv, defs) =>
      defs?.includedFeatures?.includes('WhatsApp Integration') ||
      defs?.includedDisplay?.some((d) => /whatsapp/i.test(d)) ||
      (Array.isArray(srv.features) && srv.features.some((f) => /whatsapp/i.test(f))),
  },
  {
    key: 'admin',
    label: 'Admin / CMS',
    check: (srv, defs) =>
      defs?.includedFeatures?.includes('Admin Dashboard / CMS') ||
      defs?.includedDisplay?.some((d) => /admin|cms/i.test(d)) ||
      (Array.isArray(srv.features) && srv.features.some((f) => /admin|cms/i.test(f))),
  },
  {
    key: 'payments',
    label: 'Payments',
    check: (srv, defs) =>
      defs?.includedFeatures?.includes('Payment Gateway') ||
      defs?.includedDisplay?.some((d) => /payment|checkout/i.test(d)) ||
      (Array.isArray(srv.features) && srv.features.some((f) => /payment|razorpay|stripe/i.test(f))),
  },
  {
    key: 'booking',
    label: 'Booking',
    check: (srv, defs) =>
      defs?.includedFeatures?.includes('Booking Engine') ||
      defs?.includedDisplay?.some((d) => /booking|calendar/i.test(d)) ||
      (Array.isArray(srv.features) && srv.features.some((f) => /booking|calendar/i.test(f))),
  },
  {
    key: 'seo',
    label: 'SEO',
    check: (srv, defs) =>
      defs?.includedFeatures?.includes('Advanced SEO') ||
      defs?.includedDisplay?.some((d) => /seo/i.test(d)) ||
      (Array.isArray(srv.features) && srv.features.some((f) => /seo/i.test(f))),
  },
];

function PackageCompareTable({ services, currency, rate }) {
  return (
    <section id="compare-packages" className="w-full min-w-0 flex flex-col gap-4 sm:gap-5 pt-6 sm:pt-10 border-t border-[var(--line)]/60">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#ff8a3d] mb-1.5">
            <Table2 className="w-3.5 h-3.5 shrink-0" />
            <span>Side-by-Side Comparison</span>
          </span>
          <h2 className="peelo-h2 !text-[26px] sm:!text-[36px] text-[var(--text)]">
            Compare <span className="text-[#ff5a00]">Packages</span>
          </h2>
          <p className="text-[13px] sm:text-[13.5px] text-[var(--muted)] mt-1 leading-relaxed">
            All prices are one-time development charges ({currency}). Domain, hosting &amp; applicable taxes are separate.
          </p>
        </div>
      </div>

      {/* Mobile & Tablet (< 1024px): Zero-scroll stacked comparison cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 lg:hidden w-full min-w-0">
        {services.map((srv) => {
          const defs = PACKAGE_DEFAULTS[srv.slug] || null;
          const priceLabel = getServicePriceLabel(srv, currency, rate);
          const scopeParts = [
            defs?.defaultPagesLabel || 'Custom',
            defs?.includedCatalogue
              ? defs.includedCatalogue.replace(/ included$/i, '')
              : '',
          ].filter(Boolean);
          const isHighlight = srv.slug === 'business-website' || srv.slug === 'ecommerce-pro' || srv.is_featured;

          return (
            <article
              key={`mob-${srv.id || srv.slug}`}
              className={`rounded-[22px] border p-4 flex flex-col gap-3.5 min-w-0 bg-[var(--card)] ${
                isHighlight
                  ? 'border-[#ff5a00]/45 bg-gradient-to-b from-[#ff5a00]/[0.05] to-transparent'
                  : 'border-[var(--line)]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#ff5a00]/12 border border-[#ff5a00]/25 text-[#ff8a3d] flex items-center justify-center shrink-0">
                  <DynamicIcon name={srv.icon} className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-semibold text-[15px] leading-snug text-[var(--text)]">
                      {srv.title}
                    </h3>
                    {srv.is_featured && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ff5a00]/15 text-[#ff8a3d] text-[9.5px] font-semibold leading-none shrink-0">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--dim)] mt-0.5">
                    {CATEGORY_LABELS[srv.category] || srv.category}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 px-3 rounded-2xl bg-[var(--bg-elev)] border border-[var(--line)]/70">
                <div>
                  <span className="block font-mono text-[9.5px] uppercase tracking-wider text-[var(--dim)]">
                    Price ({currency})
                  </span>
                  <span className="font-mono font-bold text-[15.5px] text-[#ff8a3d] tabular-nums">
                    {priceLabel}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[9.5px] uppercase tracking-wider text-[var(--dim)]">
                    Timeline · Scope
                  </span>
                  <span className="block font-mono text-[11.5px] font-medium text-[var(--text)]">
                    {srv.timeline} · {scopeParts[0]}
                  </span>
                  {scopeParts[1] && (
                    <span className="block font-mono text-[10px] text-[var(--dim)]">
                      {scopeParts[1]}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {COMPARE_FEATURES.map((feat) => {
                  const included = feat.check(srv, defs);
                  return (
                    <div
                      key={feat.key}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11.5px] ${
                        included
                          ? 'bg-emerald-500/[0.08] border-emerald-500/25 text-[var(--text)]'
                          : 'bg-[var(--bg-elev)]/60 border-[var(--line)]/60 text-[var(--dim)]'
                      }`}
                    >
                      {included ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-[var(--dim)] shrink-0" />
                      )}
                      <span className="truncate">{feat.label}</span>
                    </div>
                  );
                })}
              </div>

              <Link
                to={`/order?service=${encodeURIComponent(srv.slug)}`}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00] text-[#140800] font-semibold text-[13px] mt-auto"
              >
                <span>Order Package</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>
          );
        })}
      </div>

      {/* Desktop (>= 1024px): Rounded Side-by-Side Comparison Table */}
      <div className="hidden lg:block w-full min-w-0 rounded-[28px] border border-[var(--line)] bg-[var(--card)] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="w-full min-w-0 overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--bg-elev)]/90 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                <th className="sticky left-0 z-10 bg-[var(--bg-elev)] py-4 px-6 min-w-[240px] border-r border-[var(--line)]/60">
                  Package
                </th>
                <th className="py-4 px-4 whitespace-nowrap">Price ({currency})</th>
                <th className="py-4 px-4 whitespace-nowrap">Timeline</th>
                <th className="py-4 px-4 whitespace-nowrap">Scope / Pages</th>
                {COMPARE_FEATURES.map((feat) => (
                  <th key={feat.key} className="py-4 px-3 text-center whitespace-nowrap">
                    {feat.label}
                  </th>
                ))}
                <th className="py-4 px-5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]/60 text-[13.5px]">
              {services.map((srv) => {
                const defs = PACKAGE_DEFAULTS[srv.slug] || null;
                const priceLabel = getServicePriceLabel(srv, currency, rate);
                const scopeParts = [
                  defs?.defaultPagesLabel || 'Custom',
                  defs?.includedCatalogue
                    ? defs.includedCatalogue.replace(/ included$/i, '')
                    : '',
                ].filter(Boolean);
                const isHighlight = srv.slug === 'business-website' || srv.slug === 'ecommerce-pro' || srv.is_featured;

                return (
                  <tr
                    key={srv.id || srv.slug}
                    className={`group transition-colors hover:bg-[#ff5a00]/[0.06] ${
                      isHighlight ? 'bg-[#ff5a00]/[0.025]' : ''
                    }`}
                  >
                    <td className="sticky left-0 z-10 bg-[var(--card)] group-hover:bg-[#1e1712] transition-colors py-4 px-6 border-r border-[var(--line)]/60">
                      <div className="flex items-center gap-3 min-w-[210px]">
                        <span className="w-9 h-9 rounded-xl bg-[#ff5a00]/12 border border-[#ff5a00]/25 text-[#ff8a3d] flex items-center justify-center shrink-0">
                          <DynamicIcon name={srv.icon} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--text)] leading-tight text-[13.5px]">
                            {srv.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[10.5px] uppercase text-[var(--dim)]">
                              {CATEGORY_LABELS[srv.category] || srv.category}
                            </span>
                            {srv.is_featured && (
                              <span className="px-2 py-0.5 rounded-full bg-[#ff5a00]/15 text-[#ff8a3d] text-[9.5px] font-semibold leading-none">
                                Popular
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-[#ff8a3d] tabular-nums text-[13.5px]">
                        {priceLabel}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap font-mono text-[12.5px] text-[var(--muted)]">
                      {srv.timeline}
                    </td>

                    <td className="py-4 px-4">
                      <span className="block text-[12.5px] font-medium text-[var(--text)] whitespace-nowrap">
                        {scopeParts[0]}
                      </span>
                      {scopeParts[1] && (
                        <span className="block font-mono text-[10.5px] text-[var(--dim)] whitespace-nowrap">
                          {scopeParts[1]}
                        </span>
                      )}
                    </td>

                    {COMPARE_FEATURES.map((feat) => {
                      const included = feat.check(srv, defs);
                      return (
                        <td key={feat.key} className="py-4 px-3 text-center">
                          {included ? (
                            <span
                              title="Included in package"
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400"
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <span
                              title="Available as add-on in Order Studio"
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--bg-elev)] border border-[var(--line)]/60 text-[var(--dim)]"
                            >
                              <Minus className="w-3 h-3" />
                            </span>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <Link
                        to={`/order?service=${encodeURIComponent(srv.slug)}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00] text-[#140800] font-semibold text-[12.5px] hover:opacity-95 transition-opacity"
                      >
                        <span>Order</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 border-t border-[var(--line)] bg-[var(--bg-elev)]/80 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400">
                <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
              </span>
              Included (₹0 / $0 in Order Studio)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[var(--card)] border border-[var(--line)] text-[var(--dim)]">
                <Minus className="w-2.5 h-2.5" />
              </span>
              Optional paid add-on
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--dim)]">
            {services.length} package{services.length === 1 ? '' : 's'} shown
          </span>
        </div>
      </div>

      {/* Mobile Legend */}
      <div className="lg:hidden flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2.5} />
            Included (₹0 / $0)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Minus className="w-3.5 h-3.5 text-[var(--dim)]" />
            Optional add-on
          </span>
        </div>
        <span className="font-mono text-[10.5px] text-[var(--dim)]">
          {services.length} package{services.length === 1 ? '' : 's'}
        </span>
      </div>
    </section>
  );
}

export function ServicesPage() {
  const { services, loading } = useSiteConfig();
  const { currency, rate } = useCurrency();
  const [category, setCategory] = useState('all');

  const activeServices = useMemo(
    () => services.filter((s) => s.is_active !== false),
    [services]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeServices.map((s) => s.category).filter(Boolean)));
    return ['all', ...unique];
  }, [activeServices]);

  const filtered = useMemo(() => {
    if (category === 'all') return activeServices;
    return activeServices.filter((s) => s.category === category);
  }, [activeServices, category]);

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-10 pb-16 sm:pb-20 flex flex-col gap-8 sm:gap-12 overflow-x-clip">
      <div className="w-full min-w-0 flex flex-col items-center gap-5 sm:gap-6">
        <div className="text-center w-full max-w-2xl mx-auto flex flex-col items-center gap-3.5 sm:gap-5">
          <span className="cut-badge btn-glass inline-flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 font-label text-[11px] sm:text-label-sm text-orange-600 dark:text-orange-300 max-w-full text-center">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Transparent One-Time Development Pricing</span>
          </span>
          <h1 className="peelo-h2 !text-[34px] sm:!text-[52px]">
            Services &amp; <span className="text-[#ff5a00]">Pricing</span>
          </h1>
          <p className="font-body text-[14.5px] sm:text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-xl">
            Pick a package below, compare features side-by-side underneath, and customize inside our AI Order Studio.
          </p>
        </div>

        {/* Category Filter Tabs (full-width so rounded bar never clips on desktop or mobile) */}
        <div className="w-full min-w-0 max-w-full overflow-x-auto no-scrollbar py-1">
          <div className="w-max mx-auto px-1">
            <div className="inline-flex flex-nowrap items-center gap-1 p-1 sm:p-1.5 rounded-full bg-[var(--card)] border border-[var(--line)]">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`relative px-3.5 sm:px-4 py-1.5 rounded-full font-label text-[12.5px] sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'text-[#140800] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="services-filter-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00]"
                      />
                    )}
                    <span className="relative z-[1]">{CATEGORY_LABELS[cat] || cat}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {loading && activeServices.length === 0 ? (
        <div className="glass-panel h-80 animate-pulse" />
      ) : filtered.length === 0 ? (
        <WaterCard interactive={false} className="p-10 sm:p-12 text-center text-[var(--muted)]">
          No packages found in this category.
        </WaterCard>
      ) : (
        <>
          <div className="w-full min-w-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
            {filtered.map((srv, idx) => (
              <motion.div
                key={srv.id || srv.slug}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.25) }}
                className="h-full min-w-0"
              >
                <WaterCard
                  as="article"
                  className={`h-full min-w-0 p-5 sm:p-6 justify-between gap-5 sm:gap-6 ${
                    srv.is_featured
                      ? 'ring-1 ring-orange-400/50 dark:ring-orange-400/40'
                      : ''
                  }`}
                >
                  <div className="flex flex-col gap-3.5 sm:gap-4 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="drop-orb w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-orange-600 dark:text-orange-300 shrink-0">
                        <DynamicIcon name={srv.icon} className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <span className="cut-badge px-2.5 sm:px-3 py-1 bg-orange-500/10 dark:bg-orange-400/15 border border-orange-500/20 font-mono text-[11px] sm:text-label-sm text-orange-600 dark:text-orange-300 tabular-nums whitespace-nowrap">
                        {srv.timeline}
                      </span>
                    </div>

                    <div className="min-w-0">
                      {srv.is_featured && (
                        <span className="inline-block mb-1.5 font-label text-[11.5px] sm:text-label-sm text-orange-600 dark:text-orange-300">
                          Most Popular
                        </span>
                      )}
                      <h2 className="font-headline text-[19px] sm:text-[20px] leading-snug text-light-on-surface dark:text-white mb-1.5">
                        {srv.title}
                      </h2>
                      <p className="font-mono text-[18px] sm:text-[20px] font-semibold text-liquid-gradient tabular-nums break-words mb-1">
                        {getServicePriceLabel(srv, currency, rate)}
                      </p>
                      <p className="font-mono text-[10.5px] text-[var(--dim)] mb-3">
                        One-time dev · Excl. domain, hosting &amp; tax
                      </p>
                      <p className="font-body text-[13.5px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3.5 sm:mb-4 leading-relaxed">
                        {srv.short_desc}
                      </p>
                      <ul className="flex flex-col gap-2 font-body text-[13px] sm:text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {(Array.isArray(srv.features) ? srv.features : []).map((feat, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-teal-300 shrink-0 mt-0.5" />
                            <span className="min-w-0">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <Link
                    to={`/order?service=${encodeURIComponent(srv.slug)}`}
                    className="cut-btn btn-liquid w-full inline-flex items-center justify-center gap-2 px-5 py-3 font-label text-label-md mt-auto"
                  >
                    <span>Customize &amp; Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </WaterCard>
              </motion.div>
            ))}
          </div>

          <PackageCompareTable services={filtered} currency={currency} rate={rate} />
        </>
      )}
    </div>
  );
}

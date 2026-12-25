import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useCurrency } from '../context/CurrencyContext';
import { getServicePriceLabel } from '../lib/formDefaults';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-12">
      <div className="text-center max-w-2xl mx-auto flex flex-col items-center gap-5">
        <span className="cut-badge btn-glass inline-flex items-center gap-1.5 px-4 py-1.5 font-label text-label-sm text-orange-600 dark:text-orange-300">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Transparent Fixed-Scope Pricing</span>
        </span>
        <h1 className="peelo-h2">
          Services &amp; <span className="text-[#ff5a00]">Pricing</span>
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          Pick a starting blueprint and customize deliverables live inside our AI Order Studio.
        </p>

        {/* Sliding Waterdrop Filter Tabs */}
        <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-full glass-panel">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative px-5 py-2 rounded-full font-label text-label-md capitalize cursor-pointer transition-colors ${
                  active
                    ? 'text-white dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="services-filter-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full btn-liquid"
                  />
                )}
                <span className="relative z-[1]">{CATEGORY_LABELS[cat] || cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading && activeServices.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="glass-panel h-80 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {filtered.map((srv, idx) => (
            <motion.div
              key={srv.id}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="h-full"
            >
              <WaterCard
                as="article"
                className={`h-full p-6 justify-between gap-6 ${
                  srv.is_featured
                    ? 'ring-1 ring-orange-400/50 dark:ring-orange-400/40'
                    : ''
                }`}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="drop-orb w-12 h-12 flex items-center justify-center text-orange-600 dark:text-orange-300">
                      <DynamicIcon name={srv.icon} className="w-5 h-5" />
                    </div>
                    <span className="cut-badge px-3 py-1 bg-orange-500/10 dark:bg-orange-400/15 border border-orange-500/20 font-mono text-label-sm text-orange-600 dark:text-orange-300 tabular-nums">
                      {srv.timeline}
                    </span>
                  </div>

                  <div>
                    {srv.is_featured && (
                      <span className="inline-block mb-1.5 font-label text-label-sm text-orange-600 dark:text-orange-300">
                        Most Popular
                      </span>
                    )}
                    <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-white mb-1">
                      {srv.title}
                    </h2>
                    <p className="font-mono text-[22px] sm:text-[24px] font-semibold text-liquid-gradient tabular-nums mb-1">
                      {getServicePriceLabel(srv, currency, rate)}
                    </p>
                    <p className="font-mono text-[10.5px] text-[var(--dim)] mb-3">
                      One-time development · Excl. domain, hosting &amp; tax
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4 leading-relaxed">
                      {srv.short_desc}
                    </p>
                    <ul className="flex flex-col gap-2.5 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {(Array.isArray(srv.features) ? srv.features : []).map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-teal-300 shrink-0 mt-0.5" />
                          <span>{feat}</span>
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
      )}
    </div>
  );
}

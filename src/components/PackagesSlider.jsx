import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getServicePriceLabel } from '../lib/formDefaults';

const CATEGORY_LABELS = {
  all: 'All Packages',
  websites: 'Websites',
  ecommerce: 'E-Commerce',
  webapps: 'Web Apps / SaaS',
  cms: 'CMS & Blog',
  redesign: 'Redesign',
  design: 'UI/UX Design',
};

/**
 * Modern horizontal scroll-snap carousel for Stackyr Web Packages.
 * Supports category filter pills, click-drag on desktop, swipe on mobile,
 * Prev/Next buttons, and clickable progress indicator dots.
 */
export function PackagesSlider({
  services = [],
  currency = 'INR',
  rate = 85,
  heading = 'Packages',
  subheading = 'Transparent starting scopes. Slide to explore packages and customize inside our AI Order Studio.',
}) {
  const [category, setCategory] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const trackRef = useRef(null);
  const dragRef = useRef({ down: false, startX: 0, startScroll: 0, moved: false });

  const activeServices = useMemo(
    () => (Array.isArray(services) ? services.filter((s) => s.is_active !== false) : []),
    [services]
  );

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(activeServices.map((s) => s.category).filter(Boolean)));
    return uniq.length > 1 ? ['all', ...uniq] : ['all'];
  }, [activeServices]);

  const filtered = useMemo(() => {
    if (category === 'all') return activeServices;
    return activeServices.filter((s) => s.category === category);
  }, [activeServices, category]);

  const hotSlug = useMemo(() => {
    if (filtered.some((s) => s.slug === 'business-website')) return 'business-website';
    if (filtered.some((s) => s.slug === 'ecommerce-starter')) return 'ecommerce-starter';
    if (filtered.some((s) => s.slug === 'web-app-saas')) return 'web-app-saas';
    const firstFeatured = filtered.find((s) => s.is_featured === true);
    if (firstFeatured?.slug) return firstFeatured.slug;
    return filtered[1]?.slug || filtered[0]?.slug || '';
  }, [filtered]);

  // Always place the "Most picked" card in the 2nd position (center of the 3-card view)
  const ordered = useMemo(() => {
    if (filtered.length < 2 || !hotSlug) return filtered;
    const list = [...filtered];
    const hotIdx = list.findIndex((s) => s.slug === hotSlug);
    if (hotIdx !== -1 && hotIdx !== 1) {
      const [hotItem] = list.splice(hotIdx, 1);
      list.splice(1, 0, hotItem);
    }
    return list;
  }, [filtered, hotSlug]);

  const updateScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);

    const cards = Array.from(el.querySelectorAll('[data-pkg-card="true"]'));
    if (!cards.length) return;
    let best = 0;
    let minDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - el.offsetLeft - el.scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        best = i;
      }
    });
    setActiveIndex(best);
  };

  useEffect(() => {
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    }
    setActiveIndex(0);
    const id = setTimeout(updateScrollState, 120);
    return () => clearTimeout(id);
  }, [category, ordered.length]);

  useEffect(() => {
    const onResize = () => updateScrollState();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const scrollByCard = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.querySelector('[data-pkg-card="true"]');
    const step = first ? first.getBoundingClientRect().width + 20 : Math.max(320, el.clientWidth * 0.8);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const scrollToCard = (idx) => {
    const el = trackRef.current;
    if (!el) return;
    const cards = el.querySelectorAll('[data-pkg-card="true"]');
    const target = cards[idx];
    if (!target) return;
    el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior: 'smooth' });
  };

  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || !trackRef.current) return;
    if (e.target.closest('a, button')) return;
    dragRef.current = {
      down: true,
      startX: e.clientX,
      startScroll: trackRef.current.scrollLeft,
      moved: false,
    };
    trackRef.current.style.scrollSnapType = 'none';
    trackRef.current.style.cursor = 'grabbing';
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.down || !trackRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 4) dragRef.current.moved = true;
    trackRef.current.scrollLeft = dragRef.current.startScroll - dx;
  };

  const onPointerUp = () => {
    if (!dragRef.current.down || !trackRef.current) return;
    dragRef.current.down = false;
    trackRef.current.style.scrollSnapType = '';
    trackRef.current.style.cursor = '';
    updateScrollState();
  };

  if (activeServices.length === 0) return null;

  return (
    <section id="services" className="py-14 sm:py-24 overflow-x-clip">
      <div className="peelo-container min-w-0">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row justify-between items-start gap-4 sm:gap-5 mb-7 sm:mb-10">
          <div className="flex items-start gap-2 max-w-[520px] min-w-0">
            <h2 className="peelo-h2 !text-[var(--muted)] !text-[32px] sm:!text-[46px] lg:!text-[58px]">{heading}</h2>
            <span className="text-[13px] sm:text-[14px] text-[#ff8a3d] pt-1.5 sm:pt-2 font-mono font-semibold">
              ({activeServices.length})
            </span>
          </div>
          <p className="w-full lg:w-[56%] max-w-[600px] text-[15.5px] sm:text-[21px] lg:text-[23px] font-medium leading-[1.35] lg:text-right text-[var(--text)] text-balance">
            {subheading}
          </p>
        </div>

        {/* Filter Pills + Prev/Next Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-7 min-w-0">
          <div className="w-full sm:w-auto min-w-0 max-w-full overflow-x-auto no-scrollbar py-0.5">
            <div className="inline-flex flex-nowrap items-center gap-1 p-1 rounded-full bg-[var(--card)] border border-[var(--line)] min-w-max">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`relative px-4 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'text-[#140800] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-packages-cat-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00]"
                      />
                    )}
                    <span className="relative z-[1]">{CATEGORY_LABELS[cat] || cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <span className="sm:hidden font-mono text-[11.5px] text-[var(--dim)]">
              Swipe to explore →
            </span>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                disabled={!canPrev}
                aria-label="Previous packages"
                className="w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--card)] hover:border-[#ff5a00]/60 text-[var(--text)] inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                disabled={!canNext}
                aria-label="Next packages"
                className="w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--card)] hover:border-[#ff5a00]/60 text-[var(--text)] inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Snap Carousel */}
        <div
          ref={trackRef}
          onScroll={updateScrollState}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-3 -mx-1 px-1 cursor-grab select-none items-stretch"
        >
          {ordered.map((srv, idx) => {
            const isHot = srv.slug === hotSlug;
            const priceLabel = getServicePriceLabel(srv, currency, rate);
            return (
              <motion.article
                key={srv.id || srv.slug}
                data-pkg-card="true"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
                className={`peelo-plan !p-5 sm:!p-8 snap-start shrink-0 w-[88%] sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.84rem)] flex flex-col justify-between gap-4 sm:gap-5 min-w-0 ${
                  isHot ? 'peelo-plan-hot' : ''
                }`}
              >
                <div className="flex flex-col gap-3.5 sm:gap-4 min-w-0">
                  {/* Top Category + Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-[10.5px] sm:text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        isHot
                          ? 'bg-[#140800]/15 border-[#140800]/25 text-[#140800] font-semibold'
                          : 'bg-[#ff5a00]/10 border-[#ff5a00]/25 text-[#ff8a3d]'
                      }`}
                    >
                      {CATEGORY_LABELS[srv.category] || srv.category || 'Web'}
                    </span>
                    {isHot && (
                      <span className="text-[11px] sm:text-[11.5px] font-semibold px-2.5 sm:px-3 py-0.5 rounded-full bg-[#140800] text-[#ff8a3d]">
                        Most picked
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3
                    className="text-[20px] sm:text-[24px] leading-[1.15] font-bold tracking-[-0.02em]"
                    style={{ fontVariationSettings: '"wdth" 80' }}
                  >
                    {srv.title}
                  </h3>

                  {/* Independent Price Display */}
                  <div>
                    <p
                      className={`font-serif text-[27px] sm:text-[36px] leading-tight sm:leading-none tracking-[-0.02em] break-words ${
                        isHot ? 'text-[#140800]' : 'text-[var(--text)]'
                      }`}
                    >
                      {priceLabel}
                    </p>
                    <p
                      className={`text-[12.5px] font-mono mt-2 ${
                        isHot ? 'text-[#3a1500]' : 'text-[var(--muted)]'
                      }`}
                    >
                      one-time dev · {srv.timeline}
                    </p>
                  </div>

                  {/* Short Description */}
                  <p
                    className={`text-[14px] leading-relaxed line-clamp-2 ${
                      isHot ? 'peelo-plan-muted' : 'text-[var(--muted)]'
                    }`}
                  >
                    {srv.short_desc}
                  </p>

                  {/* Top 4 Deliverables */}
                  <ul className="flex flex-col gap-2.5 text-[14px] pt-1">
                    {(Array.isArray(srv.features) ? srv.features : []).slice(0, 4).map((feat, i) => (
                      <li key={i} className="peelo-plan-li">
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/order?service=${encodeURIComponent(srv.slug)}`}
                  className="p-btn w-full mt-auto"
                >
                  <span>Customize &amp; Order</span>
                </Link>
              </motion.article>
            );
          })}
        </div>

        {/* Dots + View All Link */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {ordered.map((srv, idx) => (
              <button
                key={srv.slug || idx}
                type="button"
                aria-label={`Go to ${srv.title}`}
                onClick={() => scrollToCard(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'w-6 bg-[#ff5a00]'
                    : 'w-1.5 bg-[var(--text)]/25 hover:bg-[var(--text)]/50'
                }`}
              />
            ))}
          </div>

          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#ff8a3d] hover:underline"
          >
            <span>Compare all {activeServices.length} packages</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <p className="mt-6 text-center text-[var(--dim)] text-[13.5px]">
          One-time development pricing. Domain, hosting subscriptions &amp; applicable taxes are separate.
        </p>
      </div>
    </section>
  );
}

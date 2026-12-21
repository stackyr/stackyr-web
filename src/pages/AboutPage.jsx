import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { WaterCard } from '../components/WaterCard';

export function AboutPage() {
  const { getPage, settings, loading } = useSiteConfig();
  const page = getPage('about');
  const content = page?.content_json || {};
  const stats = Array.isArray(content.stats) ? content.stats : [];

  useEffect(() => {
    if (page?.seo_title) document.title = page.seo_title;
  }, [page]);

  if (loading && !page) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel h-64 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-10">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-3xl mx-auto flex flex-col items-center gap-5"
      >
        {content.badge && (
          <span className="cut-badge btn-glass inline-flex items-center gap-2 px-4 py-1.5 font-label text-label-md text-orange-600 dark:text-orange-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{content.badge}</span>
          </span>
        )}
        <h1 className="peelo-h2">
          {content.headline || page?.title || settings?.site_name}
        </h1>
        {content.subheadline && (
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {content.subheadline}
          </p>
        )}
      </motion.section>

      {stats.length > 0 && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((st, idx) => (
            <WaterCard key={idx} className="p-6 text-center items-center justify-center gap-1">
              <p className="font-headline text-display-md-mobile font-bold text-liquid-gradient tabular-nums">
                {st.value}
              </p>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {st.label}
              </p>
            </WaterCard>
          ))}
        </section>
      )}

      {page?.content_markdown && (
        <WaterCard variant="lg" interactive={false} className="p-6 sm:p-10">
          <MarkdownRenderer content={page.content_markdown} />
          <div className="mt-8 pt-6 border-t border-zinc-300/50 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Ready to launch your next build?
            </span>
            <Link to="/order" className="cut-btn btn-liquid inline-flex items-center gap-2 px-6 py-3 font-label text-label-md">
              <span>Start Your Project</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </WaterCard>
      )}
    </div>
  );
}

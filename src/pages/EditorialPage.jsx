import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, ArrowLeft } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { MarkdownRenderer, extractHeadings } from '../components/MarkdownRenderer';
import { WaterCard } from '../components/WaterCard';

export function EditorialPage({ slugOverride }) {
  const { slug: paramSlug } = useParams();
  const slug = slugOverride || paramSlug;
  const { getPage, loading } = useSiteConfig();
  const page = getPage(slug);

  const headings = useMemo(
    () => extractHeadings(page?.content_markdown || ''),
    [page?.content_markdown]
  );

  useEffect(() => {
    if (page?.seo_title || page?.title) {
      document.title = page.seo_title || page.title;
    }
  }, [page]);

  if (loading && !page) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel h-80 animate-pulse" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-headline-lg">Page Not Found</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          This page does not exist or is currently unpublished.
        </p>
        <Link to="/" className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2.5 font-label text-label-md">
          <ArrowLeft className="w-4 h-4" />
          <span>Return Home</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-8">
      <div className="flex flex-col gap-3 max-w-3xl">
        {page.updated_at && (
          <span className="cut-badge btn-glass inline-flex items-center gap-2 px-3.5 py-1 font-mono text-label-sm text-orange-600 dark:text-orange-300 w-fit">
            <Calendar className="w-3.5 h-3.5" />
            <span>Last Updated: {new Date(page.updated_at).toLocaleDateString()}</span>
          </span>
        )}
        <h1 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface dark:text-white">
          {page.title}
        </h1>
        {page.seo_description && (
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {page.seo_description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {headings.length > 0 && (
          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <WaterCard interactive={false} className="p-5">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-white mb-3">
                Table of Contents
              </h2>
              <nav className="flex flex-col gap-2">
                {headings.map((h, i) => (
                  <a
                    key={i}
                    href={`#${h.id}`}
                    className={`font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-orange-600 dark:hover:text-orange-400 transition-colors ${
                      h.level === 3 ? 'pl-3' : ''
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </WaterCard>
          </aside>
        )}

        <WaterCard
          as="article"
          variant="lg"
          interactive={false}
          className={`${headings.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} p-6 sm:p-10`}
        >
          <MarkdownRenderer content={page.content_markdown} />
        </WaterCard>
      </div>
    </div>
  );
}

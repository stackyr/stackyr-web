import React from 'react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useTheme } from '../context/ThemeContext';

export function BrandMark({ compact = false }) {
  const { settings, loading } = useSiteConfig();
  const { theme } = useTheme();

  if (loading && !settings) {
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-[8px] bg-[#2b241e] animate-pulse" />
        {!compact && <div className="w-24 h-4 rounded-full bg-[#2b241e] animate-pulse" />}
      </div>
    );
  }

  const activeLogo =
    theme === 'dark' && settings?.logo_dark_url
      ? settings.logo_dark_url
      : settings?.logo_url;

  if (activeLogo) {
    return (
      <div className="flex items-center">
        <img
          src={activeLogo}
          alt={settings?.site_name || 'Brand logo'}
          className={
            compact
              ? 'h-9 w-auto max-w-[160px] object-contain object-left'
              : 'h-10 sm:h-11 lg:h-12 w-auto max-w-[185px] sm:max-w-[220px] lg:max-w-[250px] object-contain object-left'
          }
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 group">
      {settings?.icon_url ? (
        <img
          src={settings.icon_url}
          alt={settings?.site_name || 'Brand icon'}
          className="w-7 h-7 rounded-[8px] object-cover ring-1 ring-[#ff5a00]/40"
        />
      ) : (
        <svg viewBox="0 0 32 32" className="w-[26px] h-[26px] shrink-0 transition-transform duration-200 group-hover:scale-105">
          <rect width="32" height="32" rx="9" fill="#ff5a00" />
          <path
            d="M8.5 12.2 16 8l7.5 4.2L16 16.4 8.5 12.2Zm0 6L16 22.4l7.5-4.2"
            fill="none"
            stroke="#140800"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="2.2" fill="#fff3e6" />
        </svg>
      )}
      {!compact && settings?.site_name && (
        <span
          className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--text)]"
          style={{ fontVariationSettings: '"wdth" 80' }}
        >
          {settings.site_name}
        </span>
      )}
    </div>
  );
}

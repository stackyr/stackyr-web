import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Settings } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
import { ComingSoonPage } from '../pages/ComingSoonPage';

export function SiteModeGate({ children }) {
  const { settings, loading: configLoading } = useSiteConfig();
  const { isAdmin, loading: authLoading } = useAuth();
  const { pathname } = useLocation();

  const siteMode = settings?.site_mode || 'live';
  const isRestricted = siteMode === 'coming_soon' || siteMode === 'maintenance';
  const isStandalonePage = pathname.startsWith('/order');

  // Wait briefly on initial load when checking mode to avoid flashing the live site
  if (configLoading && !settings) {
    return <div className="min-h-screen bg-[var(--bg)]" />;
  }

  if (!isRestricted) {
    return children;
  }

  // While auth session resolves, hold neutrally so admins don't flash Coming Soon
  if (authLoading) {
    return <div className="min-h-screen bg-[var(--bg)]" />;
  }

  // Authenticated admins can preview the live site; Navbar renders the top ribbon on public pages
  if (isAdmin) {
    if (!isStandalonePage) return children;
    return (
      <>
        <div className="sticky top-0 z-50 bg-[#ff5a00] text-[#140800] px-4 py-1.5 text-[12.5px] font-semibold flex flex-wrap items-center justify-center gap-x-3 gap-y-1 shadow-md">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {siteMode === 'maintenance' ? 'Maintenance Mode' : 'Coming Soon Mode'} is ON — Only admins see the live site.
            </span>
          </span>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80"
          >
            <Settings className="w-3 h-3" />
            <span>Change Mode</span>
          </Link>
        </div>
        {children}
      </>
    );
  }

  return <ComingSoonPage mode={siteMode} />;
}

import React from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { WelcomeCouponPopup } from './WelcomeCouponPopup';
import { useSiteConfig } from '../context/SiteConfigContext';

export function PublicLayout({ children }) {
  const { configured, error } = useSiteConfig();
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="relative min-h-screen w-full max-w-[100vw] flex flex-col bg-[var(--bg)] text-[var(--text)] transition-colors duration-200 overflow-x-clip">
      {!isHome && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[520px]"
          style={{
            background:
              'radial-gradient(55% 60% at 50% 0%, rgba(255, 90, 0, 0.16) 0%, rgba(255, 138, 61, 0.05) 48%, transparent 78%)',
          }}
        />
      )}

      <Navbar />

      {(!configured || error) && (
        <div className="relative z-20 max-w-4xl mx-auto mt-24 px-4 w-full">
          <div className="glass-panel border-[#ff5a00]/50 bg-[#15120f] text-[#ffb37a] px-5 py-3.5 flex items-start gap-3 text-body-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#ff5a00]" />
            <div>
              <p className="font-semibold text-[#fff3e6]">Supabase Connection Needed</p>
              <p className="opacity-90">
                {error || 'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and run supabase/schema.sql in your Supabase SQL Editor.'}
              </p>
            </div>
          </div>
        </div>
      )}

      <main
        className={`relative z-10 flex-1 w-full min-w-0 ${isHome ? '' : 'pb-0'}`}
        style={isHome ? undefined : { paddingTop: 'calc(96px + var(--top-banner-h, 0px))' }}
      >
        {children}
      </main>
      <Footer />
      <WelcomeCouponPopup />
    </div>
  );
}

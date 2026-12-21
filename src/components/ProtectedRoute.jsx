import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WaterCard } from './WaterCard';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { loading, user, isAdmin, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[var(--bg)] overflow-hidden">
        <div className="peelo-hero-glow" aria-hidden="true" />
        <div className="relative z-10 glass-panel-lg px-8 py-5 flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          <span className="font-label text-label-lg text-light-on-surface dark:text-white">
            Verifying session...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="relative min-h-screen flex items-center justify-center px-6 bg-[var(--bg)] overflow-hidden">
        <div className="peelo-hero-glow" aria-hidden="true" />
        <WaterCard variant="lg" interactive={false} className="relative z-10 max-w-md w-full p-8 text-center items-center gap-4">
          <div className="cut-badge w-14 h-14 bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-headline text-headline-md text-light-on-surface dark:text-white">
            Access Denied
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Signed in as <span className="font-mono text-body-sm">{user.email}</span>. Administrator privileges are required to open this workspace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/my-orders" className="cut-btn btn-liquid inline-flex items-center gap-2 px-5 py-2.5 font-label text-label-md">
              <ArrowLeft className="w-4 h-4" />
              <span>Go to My Orders</span>
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="cut-badge btn-glass px-5 py-2.5 font-label text-label-md text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        </WaterCard>
      </div>
    );
  }

  return children;
}

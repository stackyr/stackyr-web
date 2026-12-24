import React, { useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Settings,
  Briefcase,
  FileText,
  MessageSquareCode,
  ClipboardList,
  Inbox,
  Users,
  Tag,
  ExternalLink,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { CurrencySwitcher } from './CurrencySwitcher';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders & Leads', icon: ClipboardList },
  { to: '/admin/coupons', label: 'Coupons & Offers', icon: Tag },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/messages', label: 'Messages', icon: Inbox },
  { to: '/admin/settings', label: 'Branding & SEO', icon: Settings },
  { to: '/admin/services', label: 'Services', icon: Briefcase },
  { to: '/admin/pages', label: 'Pages & Legal', icon: FileText },
  { to: '/admin/form-builder', label: 'Form Builder', icon: MessageSquareCode },
];

export function AdminLayout() {
  const { theme, toggleTheme } = useTheme();
  const { profile, user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const currentNav =
    ADMIN_NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to))) ||
    ADMIN_NAV[0];

  const renderSidebarLinks = (isMobile = false) => (
    <nav className="flex flex-col gap-1" aria-label="Admin Navigation">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const isActive = item.end
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => isMobile && setSidebarOpen(false)}
            className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors duration-150 ${
              isActive
                ? 'text-[#140800] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card-2)]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={isMobile ? 'admin-nav-mobile' : 'admin-nav-desktop'}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00]"
              />
            )}
            <Icon className={`w-4 h-4 shrink-0 relative z-[1] ${isActive ? 'text-[#140800]' : ''}`} />
            <span className="relative z-[1]">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  const sidebarFooter = (
    <div className="flex flex-col gap-2.5 pt-4 border-t border-[var(--line)] shrink-0">
      <div className="rounded-xl px-3 py-2.5 bg-[var(--bg-elev)] border border-[var(--line)] flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#ff5a00] text-[#140800] flex items-center justify-center font-bold text-[12px] uppercase shrink-0">
          {(profile?.full_name || user?.email || 'A').charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--text)] truncate">
            {profile?.full_name || 'Administrator'}
          </p>
          <p className="font-mono text-[11px] text-[var(--muted)] truncate">
            {user?.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[12.5px] font-medium text-[var(--text)] hover:border-[var(--line-hover)] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Site</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-rose-500/10 border border-rose-500/25 text-[12.5px] font-medium text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden flex bg-[var(--bg)] text-[var(--text)]">
      {/* Subtle warm top glow matching Peelo aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 w-[900px] h-[420px] opacity-40 dark:opacity-100"
        style={{
          background:
            'radial-gradient(60% 60% at 65% 0%, rgba(255, 90, 0, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* LOCKED DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-64 shrink-0 h-full relative z-20 border-r border-[var(--line)] bg-[var(--card)]">
        <div className="w-full h-full p-4 flex flex-col justify-between gap-4 overflow-hidden">
          <div className="flex flex-col gap-5 overflow-y-auto flex-1 min-h-0">
            <Link to="/admin" className="px-1.5 pt-1 shrink-0">
              <BrandMark />
            </Link>

            <div className="px-3 py-2 rounded-xl bg-[#ff5a00]/10 border border-[#ff5a00]/25 flex items-center gap-2 shrink-0">
              <span className="peelo-dot" />
              <span className="font-mono text-[11px] font-medium text-[#ff8a3d]">
                Realtime Live
              </span>
            </div>

            {renderSidebarLinks(false)}
          </div>

          {sidebarFooter}
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-64 max-w-[85vw] h-full bg-[var(--card)] border-r border-[var(--line)] p-4 flex flex-col justify-between gap-4 overflow-hidden"
            >
              <div className="flex flex-col gap-5 overflow-y-auto flex-1 min-h-0">
                <div className="flex items-center justify-between shrink-0">
                  <Link to="/admin" onClick={() => setSidebarOpen(false)}>
                    <BrandMark />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card-2)] inline-flex items-center justify-center cursor-pointer"
                    aria-label="Close sidebar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderSidebarLinks(true)}
              </div>
              {sidebarFooter}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* MAIN VIEWPORT: PINNED HEADER + INDEPENDENT SCROLL */}
      <div className="relative z-10 flex-1 h-full min-w-0 flex flex-col overflow-hidden">
        <header className="shrink-0 h-16 px-4 sm:px-6 lg:px-8 border-b border-[var(--line)] bg-[var(--card)]/90 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card-2)] inline-flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline font-mono text-[12px] text-[var(--dim)]">Studio</span>
              <span className="hidden sm:inline text-[var(--line-hover)]">/</span>
              <span className="font-serif text-[22px] tracking-[-0.015em] text-[var(--text)] truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CurrencySwitcher compact />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[var(--text)] hover:border-[var(--line-hover)] cursor-pointer transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/order"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[13px] font-medium text-[var(--text)] hover:border-[#ff5a00]/60 transition-colors"
            >
              <span>Order Studio</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#ff8a3d]" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="max-w-7xl w-full mx-auto">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}

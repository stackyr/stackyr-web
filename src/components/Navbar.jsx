import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sun,
  Moon,
  Shield,
  ShieldCheck,
  Settings,
  Package,
  LogIn,
  LogOut,
  ChevronDown,
  Tag,
  Copy,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sanitizeSafeUrl } from '../lib/validation';
import { getBannerTheme, getCouponBarTheme, extractCouponFromText } from '../lib/bannerThemes';
import { BrandMark } from './BrandMark';
import { CurrencySwitcher } from './CurrencySwitcher';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/track', label: 'Track' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function SlidingArrow() {
  return (
    <span className="p-btn-ico" aria-hidden="true">
      <span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h16M12.97 4.34l6.57 6.57a1.53 1.53 0 0 1 0 2.17l-6.57 6.57" />
        </svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h16M12.97 4.34l6.57 6.57a1.53 1.53 0 0 1 0 2.17l-6.57 6.57" />
        </svg>
      </span>
    </span>
  );
}

export function Navbar() {
  const { settings, bannerCoupon } = useSiteConfig();
  const { theme, toggleTheme } = useTheme();
  const { formatPrice } = useCurrency();
  const { user, profile, isAdmin, signOut } = useAuth();
  const notify = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const closeTimer = useRef(null);
  const bannerStackRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const handleCopyCode = async (code, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      notify.success(`Coupon ${code} copied!`);
      setTimeout(() => setCopiedCode(''), 1800);
    } catch {
      notify.info(`Code: ${code}`);
    }
  };

  const siteMode = settings?.site_mode || 'live';
  const showAdminModeBar = isAdmin && (siteMode === 'coming_soon' || siteMode === 'maintenance');
  const showAnnouncementBar = Boolean(settings?.banner_active && settings?.banner_text?.trim());
  const showCouponBar = Boolean(
    bannerCoupon?.code &&
      !(showAnnouncementBar && settings.banner_text.toUpperCase().includes(bannerCoupon.code.toUpperCase()))
  );
  const hasAnyBanner = showAdminModeBar || showAnnouncementBar || showCouponBar;

  // Dynamically expose active top banner stack height so hero & main layout always keep clean breathing room
  useEffect(() => {
    const updateHeight = () => {
      const h = hasAnyBanner && bannerStackRef.current ? bannerStackRef.current.offsetHeight : 0;
      document.documentElement.style.setProperty('--top-banner-h', `${h}px`);
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => {
      window.removeEventListener('resize', updateHeight);
      document.documentElement.style.setProperty('--top-banner-h', '0px');
    };
  }, [hasAnyBanner, showAdminModeBar, showAnnouncementBar, showCouponBar, settings?.banner_text, bannerCoupon?.code]);

  const bannerTheme = getBannerTheme(settings?.banner_style || 'info');
  const BannerIcon = bannerTheme.icon;
  const couponTheme = getCouponBarTheme(settings?.banner_style || 'gold_ticket');
  const safeBannerLink = settings?.banner_link ? sanitizeSafeUrl(settings.banner_link) : '';
  const detectedAnnouncementCode = extractCouponFromText(settings?.banner_text);

  const openAccount = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setAccountOpen(true);
  };

  const scheduleCloseAccount = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setAccountOpen(false), 160);
  };

  const handleSignOut = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await signOut();
    navigate('/');
  };

  const isActivePath = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const initial = (profile?.full_name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40">
        {/* Stacked Full-Width Top Banners (Admin Mode / Broadcast Announcement / Public Coupon) */}
        {hasAnyBanner && (
          <div ref={bannerStackRef} className="relative z-20 w-full flex flex-col">
            {showAdminModeBar && (
              <div className="banner-art-base banner-art-caution text-[#1a0f00] px-3 py-1.5 min-h-[32px] text-[11px] sm:text-[12.5px] font-semibold flex items-center justify-center gap-2 border-b border-amber-700/30">
                <span className="relative z-[1] inline-flex items-center gap-1.5 min-w-0">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    <span className="hidden sm:inline">
                      {siteMode === 'maintenance' ? 'Maintenance Mode' : 'Coming Soon Mode'} is ON — Only admins see the live site.
                    </span>
                    <span className="sm:hidden">
                      {siteMode === 'maintenance' ? 'Maintenance ON (Admin)' : 'Coming Soon ON (Admin)'}
                    </span>
                  </span>
                </span>
                <Link
                  to="/admin/settings"
                  className="relative z-[1] inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1a0f00]/90 text-amber-300 text-[10.5px] sm:text-[11px] font-semibold shrink-0 hover:bg-[#1a0f00]"
                >
                  <Settings className="w-2.5 h-2.5" />
                  <span>Change</span>
                </Link>
              </div>
            )}

            {showAnnouncementBar && (
              <div
                style={bannerTheme.bgStyle}
                className={`banner-art-base px-2.5 sm:px-4 py-1.5 min-h-[34px] text-[11.5px] sm:text-[12.5px] font-medium flex items-center justify-center gap-2 ${bannerTheme.bgClass}`}
              >
                <BannerIcon
                  style={bannerTheme.iconStyle}
                  className={`relative z-[1] w-3.5 h-3.5 shrink-0 ${bannerTheme.iconColor}`}
                />

                <div className="relative z-[1] banner-marquee-viewport banner-marquee-mobile-only">
                  <div className="banner-marquee-track">
                    <span>{settings.banner_text}</span>
                    <span aria-hidden="true" className="banner-marquee-dup">{settings.banner_text}</span>
                  </div>
                </div>

                {detectedAnnouncementCode && (
                  <button
                    type="button"
                    onClick={(e) => handleCopyCode(detectedAnnouncementCode, e)}
                    title={`Copy ${detectedAnnouncementCode}`}
                    style={bannerTheme.chipStyle}
                    className={`relative z-[1] inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed font-mono text-[10.5px] sm:text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${bannerTheme.chipClass}`}
                  >
                    <span>{detectedAnnouncementCode}</span>
                    {copiedCode === detectedAnnouncementCode ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                )}

                {safeBannerLink && (
                  safeBannerLink.startsWith('/') ? (
                    <Link
                      to={safeBannerLink}
                      style={bannerTheme.linkStyle}
                      className={`relative z-[1] inline-flex items-center gap-0.5 text-[11px] sm:text-[12px] font-semibold hover:opacity-80 shrink-0 ${bannerTheme.linkClass}`}
                    >
                      <span className="hidden sm:inline">View</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <a
                      href={safeBannerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={bannerTheme.linkStyle}
                      className={`relative z-[1] inline-flex items-center gap-0.5 text-[11px] sm:text-[12px] font-semibold hover:opacity-80 shrink-0 ${bannerTheme.linkClass}`}
                    >
                      <span className="hidden sm:inline">View</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )
                )}
              </div>
            )}

            {showCouponBar && (
              <div
                style={couponTheme.bgStyle}
                className={`banner-art-base px-2.5 sm:px-4 py-1.5 min-h-[34px] text-[11.5px] sm:text-[12.5px] font-medium flex items-center justify-center gap-2 ${couponTheme.bgClass}`}
              >
                <Tag
                  style={couponTheme.iconStyle}
                  className={`relative z-[1] w-3.5 h-3.5 shrink-0 ${couponTheme.iconColor}`}
                />

                <div className="relative z-[1] banner-marquee-viewport banner-marquee-mobile-only">
                  <div className="banner-marquee-track">
                    <span>
                      {bannerCoupon.title || 'Special Offer'}:{' '}
                      <strong className="font-bold">
                        {bannerCoupon.discount_type === 'percent'
                          ? `${Number(bannerCoupon.discount_value)}% OFF`
                          : `${formatPrice(bannerCoupon.discount_value)} OFF`}
                      </strong>
                      {' — use code'}
                    </span>
                    <span aria-hidden="true" className="banner-marquee-dup">
                      {bannerCoupon.title || 'Special Offer'}:{' '}
                      <strong className="font-bold">
                        {bannerCoupon.discount_type === 'percent'
                          ? `${Number(bannerCoupon.discount_value)}% OFF`
                          : `${formatPrice(bannerCoupon.discount_value)} OFF`}
                      </strong>
                      {' — use code'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleCopyCode(bannerCoupon.code, e)}
                  title={`Copy ${bannerCoupon.code}`}
                  style={couponTheme.chipStyle}
                  className={`relative z-[1] inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed font-mono text-[10.5px] sm:text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${couponTheme.chipClass}`}
                >
                  <span>{bannerCoupon.code}</span>
                  {copiedCode === bannerCoupon.code ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>

                <Link
                  to={`/order?coupon=${encodeURIComponent(bannerCoupon.code)}`}
                  style={couponTheme.linkStyle}
                  className={`relative z-[1] inline-flex items-center gap-0.5 text-[11px] sm:text-[12px] font-semibold hover:opacity-80 shrink-0 ${couponTheme.linkClass}`}
                >
                  <span className="hidden sm:inline">Use</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Navbar always gets clean breathing room BELOW any active banner */}
        <nav
          aria-label="Primary Navigation"
          className={`peelo-nav relative w-full transition-colors duration-200 ${
            hasAnyBanner ? 'pt-2 sm:pt-2.5' : ''
          } ${mobileOpen ? 'peelo-nav-open' : ''}`}
        >
          <div className="peelo-container relative z-[1] h-[76px] lg:h-[86px] flex items-center justify-between gap-5">
          {/* LEFT: Brand */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="shrink-0 p-1 focus-visible:outline-none"
          >
            <BrandMark />
          </Link>

          {/* CENTER: Plain Centered Links (Peelo Exact Style) */}
          <div className="hidden lg:flex items-center gap-6 absolute left-1/2 -translate-x-1/2">
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`p-1 text-[16px] transition-colors whitespace-nowrap ${
                    active
                      ? 'text-[#ff8a3d] font-medium'
                      : 'text-[var(--text)] hover:text-[#ff8a3d]'
                  }`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          {/* RIGHT: Clean Compact Controls + Currency + Peelo Sliding-Arrow CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Currency Switcher (Desktop) */}
            <div className="hidden lg:flex items-center">
              <CurrencySwitcher compact />
            </div>

            {/* Mobile Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--text)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Desktop Account Dropdown / Sign In */}
            {user ? (
              <div
                className="hidden lg:block relative"
                onMouseEnter={openAccount}
                onMouseLeave={scheduleCloseAccount}
              >
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-2 h-11 pl-1.5 pr-3 rounded-full border border-[var(--line)] bg-[var(--card)] hover:border-[var(--line-hover)] transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#ff5a00] text-[#140800] font-bold text-[12px] flex items-center justify-center">
                    {initial}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform ${
                      accountOpen ? 'rotate-180 text-[#ff8a3d]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full pt-2.5 w-60 z-50"
                    >
                      <div className="rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[0_24px_56px_-16px_rgba(0,0,0,0.65)] p-2 flex flex-col gap-0.5">
                        <div className="px-3 py-2 border-b border-[var(--line)] mb-1">
                          <p className="text-[13px] font-semibold text-[var(--text)] truncate">
                            {profile?.full_name || 'Account'}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--muted)] truncate">
                            {user.email}
                          </p>
                        </div>

                        <Link
                          to="/my-orders"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[14px] text-[var(--text)] hover:bg-[var(--card-2)] transition-colors"
                        >
                          <Package className="w-4 h-4 text-[var(--muted)]" />
                          <span>My Orders</span>
                        </Link>

                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[14px] text-[#ff8a3d] hover:bg-[#ff5a00]/10 transition-colors"
                          >
                            <Shield className="w-4 h-4" />
                            <span>Admin Panel</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={toggleTheme}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[14px] text-[var(--text)] hover:bg-[var(--card-2)] transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            {theme === 'dark' ? (
                              <Sun className="w-4 h-4 text-[var(--muted)]" />
                            ) : (
                              <Moon className="w-4 h-4 text-[var(--muted)]" />
                            )}
                            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                          </span>
                          <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--card-2)] text-[var(--muted)]">
                            {theme}
                          </span>
                        </button>

                        <div className="border-t border-[var(--line)] mt-1 pt-1">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[14px] text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--text)] hover:border-[var(--line-hover)] cursor-pointer transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-[var(--line)] bg-[var(--card)] text-[14px] text-[var(--text)] hover:border-[var(--line-hover)] transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}

            {/* Primary Peelo Pill Button */}
            <Link to="/order" className="hidden sm:inline-flex p-btn h-11 px-5">
              <span>Start Project</span>
              <SlidingArrow />
            </Link>

            {/* Mobile Minimal 2-line Hamburger (exact Peelo style) */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              className="lg:hidden relative w-11 h-11 bg-transparent border-0 cursor-pointer shrink-0"
            >
              <i
                className={`absolute left-3 w-5 h-[1.5px] bg-[var(--text)] transition-all duration-300 ${
                  mobileOpen ? 'top-[21px] rotate-45' : 'top-[17px]'
                }`}
              />
              <i
                className={`absolute left-3 w-5 h-[1.5px] bg-[var(--text)] transition-all duration-300 ${
                  mobileOpen ? 'top-[21px] -rotate-45' : 'top-[25px]'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:hidden relative z-[1] overflow-hidden peelo-container pb-8"
            >
              <div className="flex flex-col gap-1 pt-2 pb-5 border-b border-[var(--line)]">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `py-2 text-[26px] font-semibold tracking-[-0.02em] transition-colors ${
                        isActive ? 'text-[#ff5a00]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              <div className="pt-4 pb-2 flex items-center justify-between border-b border-[var(--line)]">
                <span className="text-[13px] font-medium text-[var(--muted)]">Currency</span>
                <CurrencySwitcher />
              </div>

              <div className="pt-5 flex flex-wrap gap-3">
                <Link
                  to="/order"
                  onClick={() => setMobileOpen(false)}
                  className="p-btn p-btn-primary w-full sm:w-auto"
                >
                  <span>Start your project</span>
                  <SlidingArrow />
                </Link>
                {user ? (
                  <>
                    <Link
                      to="/my-orders"
                      onClick={() => setMobileOpen(false)}
                      className="p-btn flex-1"
                    >
                      <span>My Orders</span>
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="p-btn flex-1 !text-[#ff8a3d]"
                      >
                        <span>Admin</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="p-btn w-full !text-rose-400"
                    >
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="p-btn w-full"
                  >
                    <span>Sign In / Register</span>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </nav>
      </div>
    </>
  );
}

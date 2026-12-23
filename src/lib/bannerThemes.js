import { Megaphone, Wrench, Tag, Sparkles, Crown, Zap, Flame } from 'lucide-react';

export const BANNER_THEMES = {
  promo: {
    key: 'promo',
    label: 'Signal Flame',
    tag: 'Promo Art',
    bgClass: 'banner-art-flame text-[#140800]',
    chipClass: 'bg-[#140800]/90 text-[#ff8a3d] border-[#140800]/60 hover:bg-[#140800]',
    icon: Flame,
    iconColor: 'text-[#140800]',
    linkClass: 'text-[#140800] underline',
  },
  gold_ticket: {
    key: 'gold_ticket',
    label: 'VIP Gold Ticket',
    tag: 'Luxury Coupon',
    bgClass: 'banner-art-gold text-[#fdf3d0] border-b border-amber-400/35',
    chipClass: 'bg-amber-400/15 text-amber-300 border-amber-400/50 hover:bg-amber-400/25',
    icon: Crown,
    iconColor: 'text-amber-300',
    linkClass: 'text-amber-300 underline',
  },
  cyber_aurora: {
    key: 'cyber_aurora',
    label: 'Midnight Aurora',
    tag: 'Modern Glow',
    bgClass: 'banner-art-aurora text-white border-b border-cyan-400/25',
    chipClass: 'bg-white/15 text-cyan-200 border-cyan-300/50 hover:bg-white/25',
    icon: Sparkles,
    iconColor: 'text-cyan-300',
    linkClass: 'text-cyan-200 underline',
  },
  emerald_pulse: {
    key: 'emerald_pulse',
    label: 'Emerald Update',
    tag: 'Release Notes',
    bgClass: 'banner-art-emerald text-emerald-50 border-b border-emerald-400/30',
    chipClass: 'bg-emerald-400/15 text-emerald-200 border-emerald-300/45 hover:bg-emerald-400/25',
    icon: Sparkles,
    iconColor: 'text-emerald-300',
    linkClass: 'text-emerald-200 underline',
  },
  crimson_flash: {
    key: 'crimson_flash',
    label: 'Flash Drop',
    tag: 'Urgent Sale',
    bgClass: 'banner-art-flash text-white border-b border-rose-300/30',
    chipClass: 'bg-white text-rose-700 border-white/80 hover:bg-rose-50',
    icon: Zap,
    iconColor: 'text-amber-200',
    linkClass: 'text-white underline',
  },
  maintenance: {
    key: 'maintenance',
    label: 'Caution Stripe',
    tag: 'Maintenance',
    bgClass: 'banner-art-caution text-[#1a0f00] border-b border-amber-700/40',
    chipClass: 'bg-[#1a0f00]/90 text-amber-300 border-[#1a0f00]',
    icon: Wrench,
    iconColor: 'text-[#1a0f00]',
    linkClass: 'text-[#1a0f00] underline',
  },
  info: {
    key: 'info',
    label: 'Obsidian Dots',
    tag: 'Studio Note',
    bgClass: 'banner-art-obsidian text-[#fff3e6] border-b border-[#ff5a00]/30',
    chipClass: 'bg-[#ff5a00]/20 text-[#ff8a3d] border-[#ff5a00]/50 hover:bg-[#ff5a00]/30',
    icon: Megaphone,
    iconColor: 'text-[#ff8a3d]',
    linkClass: 'text-[#ff8a3d] underline',
  },
  service_update: {
    key: 'service_update',
    label: 'Emerald Update',
    tag: 'Release Notes',
    bgClass: 'banner-art-emerald text-emerald-50 border-b border-emerald-400/30',
    chipClass: 'bg-emerald-400/15 text-emerald-200 border-emerald-300/45 hover:bg-emerald-400/25',
    icon: Tag,
    iconColor: 'text-emerald-300',
    linkClass: 'text-emerald-200 underline',
  },
};

export const BANNER_THEME_LIST = [
  BANNER_THEMES.promo,
  BANNER_THEMES.gold_ticket,
  BANNER_THEMES.cyber_aurora,
  BANNER_THEMES.emerald_pulse,
  BANNER_THEMES.crimson_flash,
  BANNER_THEMES.maintenance,
  BANNER_THEMES.info,
];

export function getBannerTheme(key) {
  return BANNER_THEMES[key] || BANNER_THEMES.info;
}

/**
 * Extracts a likely promo/coupon code from banner copy like:
 * "Use code SAVE15 at checkout" or "code: WELCOME15"
 */
export function extractCouponFromText(text) {
  if (!text) return '';
  const m = String(text).match(/(?:code|coupon|promo)[:\s]+([A-Z0-9_-]{3,20})/i);
  return m && m[1] ? m[1].toUpperCase() : '';
}

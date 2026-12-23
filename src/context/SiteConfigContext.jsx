import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const SiteConfigContext = createContext({
  loading: true,
  configured: isSupabaseConfigured,
  error: null,
  settings: null,
  services: [],
  pages: {},
  pagesList: [],
  formSteps: [],
  publicCoupons: [],
  bannerCoupon: null,
  popupCoupon: null,
  refreshConfig: async () => {},
  getPage: () => null,
});

export function SiteConfigProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(null);
  const [services, setServices] = useState([]);
  const [pagesList, setPagesList] = useState([]);
  const [pagesMap, setPagesMap] = useState({});
  const [formSteps, setFormSteps] = useState([]);
  const [publicCoupons, setPublicCoupons] = useState([]);

  const loadConfig = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase environment variables are not configured.');
      return;
    }

    try {
      setError(null);
      const [settingsRes, servicesRes, pagesRes, stepsRes] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('services').select('*').order('sort_order', { ascending: true }),
        supabase.from('site_pages').select('*').order('slug', { ascending: true }),
        supabase.from('form_steps').select('*').order('step_order', { ascending: true }),
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (servicesRes.error) throw servicesRes.error;
      if (pagesRes.error) throw pagesRes.error;
      if (stepsRes.error) throw stepsRes.error;

      setSettings(settingsRes.data || null);
      setServices(servicesRes.data || []);
      const pList = pagesRes.data || [];
      setPagesList(pList);
      const map = {};
      pList.forEach((p) => {
        map[p.slug] = p;
      });
      setPagesMap(map);
      setFormSteps(stepsRes.data || []);

      // Fetch active public coupons gracefully (never blocks site if table isn't migrated yet)
      try {
        const couponsRes = await supabase
          .from('coupons')
          .select('id, code, title, description, discount_type, discount_value, min_order_amount, max_discount, show_in_banner, show_in_popup, expires_at')
          .eq('is_active', true)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false });
        if (!couponsRes.error) {
          const now = Date.now();
          const valid = (couponsRes.data || []).filter(
            (c) => !c.expires_at || new Date(c.expires_at).getTime() > now
          );
          setPublicCoupons(valid);
        } else {
          setPublicCoupons([]);
        }
      } catch {
        setPublicCoupons([]);
      }
    } catch (err) {
      console.error('[SiteConfigContext] Load error:', err);
      setError(err?.message || 'Failed to load site configuration from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Apply dynamic SEO title, meta description, favicon, and accent color
  useEffect(() => {
    if (!settings) return;

    if (settings.seo_title || settings.site_name) {
      document.title = settings.seo_title || `${settings.site_name}${settings.tagline ? ` — ${settings.tagline}` : ''}`;
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.seo_description) {
      metaDesc.setAttribute('content', settings.seo_description);
    }

    if (settings.favicon_url) {
      const faviconEl = document.getElementById('dynamic-favicon');
      if (faviconEl) {
        faviconEl.setAttribute('href', settings.favicon_url);
      }
    }

    if (settings.accent_color) {
      document.documentElement.style.setProperty('--accent-color', settings.accent_color);
      const hex = settings.accent_color.replace('#', '').trim();
      if (/^[0-9a-fA-F]{6}$/.test(hex)) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        document.documentElement.style.setProperty('--accent-rgb', `${r} ${g} ${b}`);
      }
    }
  }, [settings]);

  const getPage = useCallback((slug) => pagesMap[slug] || null, [pagesMap]);
  const bannerCoupon = publicCoupons.find((c) => c.show_in_banner) || null;
  const popupCoupon = publicCoupons.find((c) => c.show_in_popup) || null;

  return (
    <SiteConfigContext.Provider
      value={{
        loading,
        configured: isSupabaseConfigured,
        error,
        settings,
        services,
        pages: pagesMap,
        pagesList,
        formSteps,
        publicCoupons,
        bannerCoupon,
        popupCoupon,
        refreshConfig: loadConfig,
        getPage,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}

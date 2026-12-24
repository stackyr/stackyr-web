import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Automatically resets scroll to top on every route navigation (including Admin main pane).
 * Preserves hash anchor scrolling (e.g. /#services, /#how).
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    // Reset window scroll immediately (using auto/instant to avoid smooth scroll lag across pages)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    // Also reset Admin Dashboard independent scroll container when switching sidebar tabs
    const adminMain = document.querySelector('main');
    if (adminMain && adminMain.scrollTop > 0) {
      adminMain.scrollTop = 0;
    }
  }, [pathname, hash]);

  return null;
}

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'stackyr_currency';
const RATE_CACHE_KEY = 'stackyr_usd_inr_rate_v1';
const DEFAULT_USD_TO_INR = 85;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

const CurrencyContext = createContext({
  currency: 'INR',
  symbol: '₹',
  rate: DEFAULT_USD_TO_INR,
  setCurrency: () => {},
  toggleCurrency: () => {},
  convertFromUsd: (usd) => usd * DEFAULT_USD_TO_INR,
  formatPrice: (usd) => `₹${Math.round((Number(usd) || 0) * DEFAULT_USD_TO_INR).toLocaleString('en-IN')}`,
  formatDual: (usd, inr) => `₹${Math.round(Number(inr) || (Number(usd) || 0) * DEFAULT_USD_TO_INR).toLocaleString('en-IN')}`,
  formatCompact: (usd) => `₹${Math.round((Number(usd) || 0) * DEFAULT_USD_TO_INR).toLocaleString('en-IN')}`,
});

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'USD' || saved === 'INR' ? saved : 'INR';
    } catch {
      return 'INR';
    }
  });

  const [rate, setRate] = useState(() => {
    try {
      const cached = JSON.parse(window.localStorage.getItem(RATE_CACHE_KEY) || 'null');
      if (cached?.rate && Number(cached.rate) > 40 && Number(cached.rate) < 200) {
        return Number(cached.rate);
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_USD_TO_INR;
  });

  // Refresh live USD -> INR rate every 6 hours (zero API key, graceful fallback to 85)
  useEffect(() => {
    let active = true;
    async function fetchRate() {
      try {
        const cached = JSON.parse(window.localStorage.getItem(RATE_CACHE_KEY) || 'null');
        if (cached?.ts && Date.now() - cached.ts < SIX_HOURS_MS && cached?.rate) {
          return;
        }
      } catch {
        // ignore
      }

      try {
        const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=INR');
        if (!res.ok) return;
        const data = await res.json();
        const liveRate = Number(data?.rates?.INR);
        if (active && Number.isFinite(liveRate) && liveRate > 40 && liveRate < 200) {
          setRate(liveRate);
          try {
            window.localStorage.setItem(
              RATE_CACHE_KEY,
              JSON.stringify({ rate: liveRate, ts: Date.now() })
            );
          } catch {
            // ignore
          }
        }
      } catch {
        // Graceful fallback keeps cached/default rate
      }
    }
    fetchRate();
    return () => {
      active = false;
    };
  }, []);

  const setCurrency = useCallback((next) => {
    const clean = next === 'USD' ? 'USD' : 'INR';
    setCurrencyState(clean);
    try {
      window.localStorage.setItem(STORAGE_KEY, clean);
    } catch {
      // ignore
    }
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const next = prev === 'INR' ? 'USD' : 'INR';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const convertFromUsd = useCallback(
    (usdAmount) => {
      const num = Number(usdAmount) || 0;
      if (currency === 'INR') {
        return Math.round(num * rate);
      }
      return Math.round(num);
    },
    [currency, rate]
  );

  const formatPrice = useCallback(
    (usdAmount, { decimals = 0 } = {}) => {
      const num = Number(usdAmount) || 0;
      if (currency === 'INR') {
        const inr = Math.round(num * rate);
        return `₹${inr.toLocaleString('en-IN')}`;
      }
      return `$${num.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    },
    [currency, rate]
  );

  const formatDual = useCallback(
    (usdAmount, inrAmount, { decimals = 0 } = {}) => {
      if (currency === 'INR') {
        const hasExplicitInr = inrAmount !== undefined && inrAmount !== null && inrAmount !== '';
        const inr = hasExplicitInr ? Number(inrAmount) : Math.round((Number(usdAmount) || 0) * rate);
        return `₹${Math.round(inr).toLocaleString('en-IN')}`;
      }
      const hasExplicitUsd = usdAmount !== undefined && usdAmount !== null && usdAmount !== '';
      const usd = hasExplicitUsd ? Number(usdAmount) : Math.round((Number(inrAmount) || 0) / rate);
      return `$${usd.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    },
    [currency, rate]
  );

  const formatCompact = useCallback(
    (usdAmount) => {
      const num = Number(usdAmount) || 0;
      if (currency === 'INR') {
        const inr = num * rate;
        if (inr >= 100000) return `₹${(inr / 100000).toFixed(1).replace(/\.0$/, '')}L`;
        if (inr >= 1000) return `₹${Math.round(inr / 1000)}k`;
        return `₹${Math.round(inr)}`;
      }
      if (num >= 1000) return `$${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
      return `$${Math.round(num)}`;
    },
    [currency, rate]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        symbol: currency === 'INR' ? '₹' : '$',
        rate,
        setCurrency,
        toggleCurrency,
        convertFromUsd,
        formatPrice,
        formatDual,
        formatCompact,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

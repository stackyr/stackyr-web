import React from 'react';
import { useCurrency } from '../context/CurrencyContext';

/**
 * Compact universal INR / USD currency pill toggle.
 * Defaults to INR (₹) and converts all USD base amounts site-wide.
 */
export function CurrencySwitcher({ compact = false }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <div
      role="group"
      aria-label="Currency switcher"
      className="inline-flex items-center p-0.5 rounded-full border border-[var(--line)] bg-[var(--card)] shrink-0"
    >
      {[
        { code: 'INR', label: compact ? '₹' : '₹ INR' },
        { code: 'USD', label: compact ? '$' : '$ USD' },
      ].map((item) => {
        const active = currency === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setCurrency(item.code)}
            aria-pressed={active}
            title={`Switch prices to ${item.code}`}
            className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-[11.5px] font-mono font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#ff5a00] text-[#140800]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

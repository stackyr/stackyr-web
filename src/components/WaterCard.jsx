import React from 'react';

const INNER_FLEX_RE = /^(?:(?:sm|md|lg|xl|2xl):)?(?:gap-|items-|justify-|content-|place-|flex-row|flex-wrap|grid(?:\s|$|-)|grid-cols-|space-[xy]-)/;

/**
 * Clean Espresso & Line Studio Card matching the Peelo design system.
 * Preserves the exact layout-class forwarding API used across all public & admin pages.
 */
export function WaterCard({
  as: Tag = 'div',
  variant = 'md',
  interactive = true,
  className = '',
  children,
  ...props
}) {
  const tokens = className.split(/\s+/).filter(Boolean);
  const outerTokens = [];
  const innerTokens = [];

  for (const tok of tokens) {
    if (INNER_FLEX_RE.test(tok)) {
      innerTokens.push(tok);
    } else {
      outerTokens.push(tok);
    }
  }

  const hasGrid = innerTokens.some(
    (t) => /^(?:(?:sm|md|lg|xl|2xl):)?grid$/.test(t) || t.includes('grid-cols-')
  );
  const innerLayout = hasGrid
    ? innerTokens.join(' ')
    : `flex flex-col ${innerTokens.join(' ')}`;

  const baseClass = variant === 'lg' ? 'cut-card-lg' : 'cut-card';
  const hoverClass = interactive ? 'cut-card-hover' : '';

  return (
    <Tag
      className={`${baseClass} ${hoverClass} ${outerTokens.join(' ')}`}
      {...props}
    >
      <div className={`relative z-[1] h-full w-full ${innerLayout}`}>{children}</div>
    </Tag>
  );
}

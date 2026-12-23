import React from 'react';
import { sanitizeSafeUrl } from '../lib/validation';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function extractHeadings(markdown) {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  const headings = [];
  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
        id: slugify(match[2].trim()),
      });
    }
  }
  return headings;
}

function formatInline(text) {
  // Handle **bold**, `code`, and [link](url)
  const parts = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const codeMatch = remaining.match(/`([^`]+)`/);
    const linkMatch = remaining.match(/\[([^\]]+)\]\(([^)]+)\)/);

    const candidates = [
      boldMatch ? { type: 'bold', match: boldMatch } : null,
      codeMatch ? { type: 'code', match: codeMatch } : null,
      linkMatch ? { type: 'link', match: linkMatch } : null,
    ].filter(Boolean);

    if (candidates.length === 0) {
      parts.push(remaining);
      break;
    }

    candidates.sort((a, b) => a.match.index - b.match.index);
    const first = candidates[0];
    if (first.match.index > 0) {
      parts.push(remaining.slice(0, first.match.index));
    }

    if (first.type === 'bold') {
      parts.push(
        <strong key={keyIdx++} className="font-semibold text-light-on-surface dark:text-dark-on-surface">
          {first.match[1]}
        </strong>
      );
    } else if (first.type === 'code') {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container-high font-mono text-body-sm text-light-primary dark:text-dark-primary"
        >
          {first.match[1]}
        </code>
      );
    } else if (first.type === 'link') {
      const safeHref = sanitizeSafeUrl(first.match[2]);
      const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
      parts.push(
        <a
          key={keyIdx++}
          href={safeHref}
          className="text-light-primary dark:text-dark-primary underline underline-offset-2"
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
        >
          {first.match[1]}
        </a>
      );
    }

    remaining = remaining.slice(first.match.index + first.match[0].length);
  }

  return parts;
}

export function MarkdownRenderer({ content }) {
  if (!content) return null;
  const lines = content.split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (keyBase) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`list-${keyBase}`} className="flex flex-col gap-2.5 pl-5 list-disc text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant my-3">
          {listItems.map((item, i) => (
            <li key={i}>{formatInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(idx);
      const text = line.slice(4).trim();
      blocks.push(
        <h3
          key={idx}
          id={slugify(text)}
          className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface mt-6 mb-2 scroll-mt-28"
        >
          {text}
        </h3>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(idx);
      const text = line.slice(3).trim();
      blocks.push(
        <h2
          key={idx}
          id={slugify(text)}
          className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface mt-8 mb-3 scroll-mt-28"
        >
          {text}
        </h2>
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushList(idx);
      const text = line.slice(2).trim();
      blocks.push(
        <h1
          key={idx}
          id={slugify(text)}
          className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-4 mb-4 scroll-mt-28"
        >
          {text}
        </h1>
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2).trim());
      return;
    }

    flushList(idx);
    blocks.push(
      <p key={idx} className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed my-3">
        {formatInline(line)}
      </p>
    );
  });

  flushList('end');
  return <div className="flex flex-col">{blocks}</div>;
}

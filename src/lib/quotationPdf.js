import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PACKAGE_DEFAULTS, DEFAULT_SERVICE_INR_MAP, DEFAULT_SERVICE_USD_MAP } from './formDefaults';

export const CURRENCIES = {
  INR: { symbol: 'INR ', uiSymbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', uiSymbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: 'EUR ', uiSymbol: '€', locale: 'en-IE', label: 'EUR (€)' },
  GBP: { symbol: 'GBP ', uiSymbol: '£', locale: 'en-GB', label: 'GBP (£)' },
};

/**
 * Resolves the authoritative currency for an order:
 * 1. Locked quotation currency (if a quotation exists)
 * 2. Client's selected currency saved at order submission (answers.preferred_currency)
 * 3. Legacy heuristic if budget string starts with '$'
 * 4. Default 'INR'
 */
export function getOrderCurrency(order) {
  const qCurr = order?.quotation_data?.currency;
  if (qCurr && CURRENCIES[qCurr]) return qCurr;

  const pref = order?.answers?.preferred_currency;
  if (pref && CURRENCIES[pref]) return pref;

  const budgetStr = String(order?.budget || '').trim();
  if (budgetStr.startsWith('$') || /^USD\b/i.test(budgetStr)) return 'USD';
  if (budgetStr.startsWith('₹') || /^INR\b/i.test(budgetStr)) return 'INR';

  return 'INR';
}

/**
 * Resolves the USD -> INR exchange rate captured on the order, falling back to live/default rate.
 */
export function getOrderExchangeRate(order, fallbackRate = 85) {
  const captured = Number(order?.answers?.exchange_rate);
  if (Number.isFinite(captured) && captured > 40 && captured < 200) {
    return captured;
  }
  const fb = Number(fallbackRate);
  return Number.isFinite(fb) && fb > 40 && fb < 200 ? fb : 85;
}

/**
 * Converts an amount between INR and USD using the provided USD->INR rate.
 */
export function convertCurrencyAmount(amount, fromCurrency, toCurrency, usdToInrRate = 85) {
  const num = Number(amount) || 0;
  if (fromCurrency === toCurrency || !num) return num;
  const r = Number(usdToInrRate) > 0 ? Number(usdToInrRate) : 85;
  if (fromCurrency === 'USD' && toCurrency === 'INR') return Math.round(num * r);
  if (fromCurrency === 'INR' && toCurrency === 'USD') return Math.round((num / r) * 100) / 100;
  return num;
}

/**
 * PDF-safe money formatter (ASCII symbols so jsPDF Helvetica never renders missing glyph boxes).
 */
export function formatMoney(amount, currency = 'INR') {
  const num = Number(amount) || 0;
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  return `${cfg.symbol}${num.toLocaleString(cfg.locale, {
    minimumFractionDigits: currency === 'INR' ? 0 : 2,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
  })}`;
}

/**
 * UI / Email / WhatsApp money formatter (renders crisp Unicode ₹ / $ / € / £ symbols).
 */
export function formatDisplayMoney(amount, currency = 'INR', { decimals } = {}) {
  const num = Number(amount) || 0;
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const d =
    decimals !== undefined
      ? decimals
      : currency === 'INR' || Number.isInteger(num)
        ? 0
        : 2;
  return `${cfg.uiSymbol}${num.toLocaleString(cfg.locale, {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })}`;
}

export function computeQuotationTotals(quotation) {
  const items = Array.isArray(quotation?.items) ? quotation.items : [];
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0),
    0
  );

  const discountVal = Number(quotation?.discount_value) || 0;
  const discountAmount =
    quotation?.discount_type === 'percent'
      ? (subtotal * Math.min(100, Math.max(0, discountVal))) / 100
      : Math.min(subtotal, Math.max(0, discountVal));

  const taxable = Math.max(0, subtotal - discountAmount);
  const taxRate = Math.max(0, Number(quotation?.tax_rate) || 0);
  const taxAmount = (taxable * taxRate) / 100;
  const total = taxable + taxAmount;

  return { subtotal, discountAmount, taxAmount, total };
}

export function buildDefaultQuotation(order, existing = null, settings = null, fallbackRate = 85) {
  if (existing && Array.isArray(existing.items) && existing.items.length > 0) {
    return {
      ...existing,
      currency: existing.currency && CURRENCIES[existing.currency] ? existing.currency : getOrderCurrency(order),
      exchange_rate: Number(existing.exchange_rate) || getOrderExchangeRate(order, fallbackRate),
      authorized_name: existing.authorized_name || settings?.default_signatory_name || '',
      authorized_role: existing.authorized_role || settings?.default_signatory_role || 'Authorized Signatory',
      authorized_signature: existing.authorized_signature || settings?.default_signature_url || '',
      company_stamp: existing.company_stamp || settings?.default_stamp_url || '',
    };
  }

  const today = new Date();
  const validDate = new Date(today);
  validDate.setDate(today.getDate() + 14);

  const serviceSlug = order?.service_slug || order?.answers?.project_type || '';
  const pkgDefaults = PACKAGE_DEFAULTS[serviceSlug] || null;
  const serviceTitle = (order?.answers?.project_title_snapshot || serviceSlug || 'Custom Digital Product')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const orderCurrency = getOrderCurrency(order);
  const exRate = getOrderExchangeRate(order, fallbackRate);

  // Prefer structured itemized lines captured at order submission (never double-charges included features)
  const storedLineItems = Array.isArray(order?.answers?.line_items)
    ? order.answers.line_items
    : [];

  let items = [];
  if (storedLineItems.length > 0) {
    items = storedLineItems.map((li) => {
      const rateVal =
        orderCurrency === 'INR'
          ? Number(li.inr ?? li.price ?? 0)
          : orderCurrency === 'USD'
            ? Number(li.usd ?? li.price ?? 0)
            : Number(li.price ?? li.usd ?? 0);
      return {
        description: li.category ? `${li.category}: ${li.name}` : String(li.name || 'Deliverable'),
        details: li.details || '',
        qty: 1,
        rate: rateVal,
      };
    });
  } else {
    const parsedBudget = (() => {
      if (order?.quote_amount !== null && order?.quote_amount !== undefined) {
        return Number(order.quote_amount) || 0;
      }
      if (orderCurrency === 'INR') {
        const explicitInr = Number(order?.answers?.estimated_inr);
        if (Number.isFinite(explicitInr) && explicitInr > 0) return Math.round(explicitInr);
        if (serviceSlug && DEFAULT_SERVICE_INR_MAP[serviceSlug]) return DEFAULT_SERVICE_INR_MAP[serviceSlug];
      }
      if (orderCurrency === 'USD') {
        const explicitUsd = Number(order?.answers?.estimated_usd);
        if (Number.isFinite(explicitUsd) && explicitUsd > 0) return Math.round(explicitUsd * 100) / 100;
        if (serviceSlug && DEFAULT_SERVICE_USD_MAP[serviceSlug]) return DEFAULT_SERVICE_USD_MAP[serviceSlug];
      }
      const rawBudget = String(order?.budget || '').split('(')[0].trim();
      const digits = rawBudget.replace(/[^\d.]/g, '');
      const numeric = Number(digits) || 0;
      if (numeric > 0) return numeric;
      return orderCurrency === 'INR' ? 14999 : 349;
    })();

    items = [
      {
        description: `${serviceTitle} — Architecture, UI/UX & Engineering`,
        details: pkgDefaults?.includedDisplay?.length
          ? `Included: ${pkgDefaults.includedDisplay.join(', ')}`
          : 'Responsive frontend, backend integration, QA testing & deployment',
        qty: 1,
        rate: parsedBudget,
      },
    ];
  }

  // Carry over any coupon discount applied during order submission
  const storedDiscount = Number(order?.discount_amount ?? order?.answers?.discount_amount ?? 0);
  const manualItems = Array.isArray(order?.answers?.manual_quote_items)
    ? order.answers.manual_quote_items
    : [];
  const manualNote = manualItems.length > 0
    ? `\nItems requiring manual scope confirmation: ${manualItems.join('; ')}.`
    : '';

  return {
    quote_number: `QTN-${order?.order_code || 'DRAFT'}`,
    issue_date: today.toISOString().slice(0, 10),
    valid_until: validDate.toISOString().slice(0, 10),
    currency: orderCurrency,
    exchange_rate: exRate,
    project_title: serviceTitle,
    items,
    discount_type: 'flat',
    discount_value: storedDiscount > 0 ? storedDiscount : 0,
    tax_rate: 0,
    payment_terms:
      '50% advance to initiate architecture & design sprint. 50% upon final staging approval and full source-code handover.',
    notes:
      'One-time development charge only. Domain registration, hosting subscriptions, annual renewals, paid plugins, third-party APIs, and business email are billed separately at actual provider cost. Applicable taxes are charged separately.' + manualNote,
    authorized_name: settings?.default_signatory_name || '',
    authorized_role: settings?.default_signatory_role || 'Authorized Signatory',
    authorized_signature: settings?.default_signature_url || '',
    company_stamp: settings?.default_stamp_url || '',
    authorized_signed_at: '',
    client_signature: '',
    client_signer_name: '',
    client_signed_at: '',
  };
}

/**
 * Converts a remote http(s) image URL to a PNG data URL so jsPDF always embeds it reliably.
 * Passes existing data: URLs straight through.
 */
async function resolveImageDataUrl(src) {
  if (!src) return '';
  if (String(src).startsWith('data:')) return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 300;
        canvas.height = img.naturalHeight || 120;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}

/**
 * Async wrapper that auto-applies default signature & company stamp from site_settings
 * and safely converts remote Supabase Storage URLs into embeddable PNG data URLs.
 */
export async function generateQuotationPdfAsync({ order, quotation, settings }) {
  const sigSrc = quotation?.authorized_signature || settings?.default_signature_url || '';
  const stampSrc = quotation?.company_stamp || settings?.default_stamp_url || '';

  const [resolvedSig, resolvedStamp, resolvedClientSig] = await Promise.all([
    resolveImageDataUrl(sigSrc),
    resolveImageDataUrl(stampSrc),
    resolveImageDataUrl(quotation?.client_signature || ''),
  ]);

  const enriched = {
    ...quotation,
    authorized_name: quotation?.authorized_name || settings?.default_signatory_name || '',
    authorized_role: quotation?.authorized_role || settings?.default_signatory_role || 'Authorized Signatory',
    authorized_signature: resolvedSig,
    company_stamp: resolvedStamp,
    client_signature: resolvedClientSig,
  };

  return generateQuotationPdf({ order, quotation: enriched, settings });
}

/**
 * Generates a crisp, print-ready vector PDF quotation using jsPDF + AutoTable.
 * Returns { doc, blob, base64, filename, totals }.
 */
export function generateQuotationPdf({ order, quotation, settings }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 42;
  const totals = computeQuotationTotals(quotation);
  const currency = quotation.currency || getOrderCurrency(order);
  const siteName = settings?.site_name || 'STACKYR Web';

  // ---- TOP HEADER BAR (Espresso #0a0908 + Vermilion #ff5a00 Accent Strip) ----
  doc.setFillColor(10, 9, 8);
  doc.rect(0, 0, pageW, 118, 'F');
  doc.setFillColor(255, 90, 0);
  doc.rect(0, 118, pageW, 4, 'F');

  // Brand name & tagline
  doc.setTextColor(255, 243, 230);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(siteName.toUpperCase(), margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 138, 61);
  doc.text(settings?.tagline || 'Web Agency & Engineering Studio', margin, 65);

  doc.setFontSize(8.5);
  doc.setTextColor(184, 169, 154);
  const brandMeta = [
    settings?.contact_email,
    settings?.phone,
    settings?.address,
  ]
    .filter(Boolean)
    .join('  |  ');
  if (brandMeta) doc.text(brandMeta, margin, 90);

  // Right-side "QUOTATION" label & Quote #
  doc.setTextColor(255, 243, 230);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('QUOTATION', pageW - margin, 50, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 179, 122);
  doc.text(`Ref: ${quotation.quote_number || `QTN-${order?.order_code || ''}`}`, pageW - margin, 68, { align: 'right' });
  doc.setTextColor(184, 169, 154);
  doc.text(`Order ID: ${order?.order_code || '—'}`, pageW - margin, 84, { align: 'right' });

  // ---- CLIENT & META CARDS ----
  const cardY = 144;
  const cardH = 82;
  const halfW = (pageW - margin * 2 - 14) / 2;

  // Prepared For card
  doc.setFillColor(250, 246, 240);
  doc.setDrawColor(226, 210, 190);
  doc.roundedRect(margin, cardY, halfW, cardH, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 90, 0);
  doc.text('PREPARED FOR', margin + 14, cardY + 18);

  doc.setFontSize(12);
  doc.setTextColor(20, 8, 0);
  doc.text(order?.client_name || 'Valued Client', margin + 14, cardY + 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 76, 62);
  if (order?.client_email) doc.text(order.client_email, margin + 14, cardY + 52);
  if (order?.client_phone) doc.text(order.client_phone, margin + 14, cardY + 66);

  // Proposal Metadata card
  const rightX = margin + halfW + 14;
  doc.setFillColor(250, 246, 240);
  doc.roundedRect(rightX, cardY, halfW, cardH, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 90, 0);
  doc.text('PROPOSAL DETAILS', rightX + 14, cardY + 18);

  doc.setFontSize(9);
  doc.setTextColor(20, 8, 0);
  const metaRows = [
    ['Project:', quotation.project_title || 'Custom Build'],
    ['Issue Date:', quotation.issue_date || new Date().toISOString().slice(0, 10)],
    ['Valid Until:', quotation.valid_until || '—'],
    ['Timeline:', order?.timeline || 'To be confirmed'],
  ];
  metaRows.forEach(([k, v], i) => {
    const ry = cardY + 34 + i * 13;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(110, 92, 76);
    doc.text(k, rightX + 14, ry);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 8, 0);
    doc.text(String(v).slice(0, 34), rightX + 76, ry);
  });

  // ---- LINE ITEMS TABLE ----
  const tableRows = (quotation.items || []).map((item, idx) => {
    const desc = item.details ? `${item.description || ''}\n${item.details}` : item.description || '';
    const lineTotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
    return [
      String(idx + 1).padStart(2, '0'),
      desc,
      String(item.qty || 1),
      formatMoney(item.rate, currency),
      formatMoney(lineTotal, currency),
    ];
  });

  autoTable(doc, {
    startY: cardY + cardH + 22,
    margin: { left: margin, right: margin },
    head: [['#', 'Deliverable / Scope', 'Qty', 'Unit Price', 'Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [21, 18, 15],
      textColor: [255, 243, 230],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
      cellPadding: 9,
    },
    columnStyles: {
      0: { cellWidth: 32, halign: 'center', textColor: [255, 90, 0], fontStyle: 'bold' },
      1: { cellWidth: 'auto', textColor: [24, 13, 5] },
      2: { cellWidth: 44, halign: 'center' },
      3: { cellWidth: 88, halign: 'right' },
      4: { cellWidth: 94, halign: 'right', fontStyle: 'bold', textColor: [20, 8, 0] },
    },
    styles: {
      fontSize: 9,
      cellPadding: 9,
      lineColor: [228, 214, 198],
      lineWidth: 0.6,
      valign: 'top',
    },
    alternateRowStyles: {
      fillColor: [252, 249, 244],
    },
  });

  // ---- TOTALS SUMMARY BOX ----
  let afterTableY = (doc.lastAutoTable?.finalY || 400) + 18;
  if (afterTableY > pageH - 220) {
    doc.addPage();
    afterTableY = 48;
  }

  const sumW = 225;
  const sumX = pageW - margin - sumW;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 76, 62);
  doc.text('Subtotal', sumX, afterTableY + 12);
  doc.setTextColor(20, 8, 0);
  doc.text(formatMoney(totals.subtotal, currency), pageW - margin, afterTableY + 12, { align: 'right' });

  let cursorY = afterTableY + 30;
  if (totals.discountAmount > 0) {
    doc.setTextColor(90, 76, 62);
    const dLabel =
      quotation.discount_type === 'percent'
        ? `Discount (${quotation.discount_value}%)`
        : 'Discount';
    doc.text(dLabel, sumX, cursorY);
    doc.setTextColor(16, 145, 96);
    doc.text(`- ${formatMoney(totals.discountAmount, currency)}`, pageW - margin, cursorY, { align: 'right' });
    cursorY += 18;
  }

  if (totals.taxAmount > 0) {
    doc.setTextColor(90, 76, 62);
    doc.text(`Tax / GST (${quotation.tax_rate}%)`, sumX, cursorY);
    doc.setTextColor(20, 8, 0);
    doc.text(formatMoney(totals.taxAmount, currency), pageW - margin, cursorY, { align: 'right' });
    cursorY += 18;
  }

  // Grand Total Pill Bar
  doc.setFillColor(255, 90, 0);
  doc.roundedRect(sumX - 10, cursorY - 6, sumW + 10, 32, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(20, 8, 0);
  doc.text('GRAND TOTAL', sumX + 2, cursorY + 14);
  doc.setFontSize(12);
  doc.text(formatMoney(totals.total, currency), pageW - margin - 6, cursorY + 14, { align: 'right' });

  // ---- TERMS & NOTES (Left column alongside summary) ----
  const leftW = pageW - margin * 2 - sumW - 28;
  let termsY = afterTableY + 10;
  if (quotation.payment_terms) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 90, 0);
    doc.text('PAYMENT TERMS', margin, termsY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 62, 50);
    const lines = doc.splitTextToSize(quotation.payment_terms, leftW);
    doc.text(lines, margin, termsY + 13);
    termsY += 18 + lines.length * 11;
  }

  if (quotation.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 90, 0);
    doc.text('NOTES', margin, termsY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 62, 50);
    const lines = doc.splitTextToSize(quotation.notes, leftW);
    doc.text(lines, margin, termsY + 13);
  }

  // ---- 3-COLUMN SIGNATURES & CENTER SEAL (Authorized | Company Seal | Client) ----
  const footY = pageH - 96;
  const sigW = 166;
  const leftSigX = margin;
  const centerX = pageW / 2;
  const rightSigX = pageW - margin - sigW;

  // Approved stamp badge if client signed
  if (quotation.client_signature && quotation.client_signed_at) {
    doc.setFillColor(16, 185, 129);
    doc.roundedRect(pageW - margin - 134, 10, 134, 20, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('SIGNED & APPROVED', pageW - margin - 67, 23, { align: 'center' });
  }

  // Subtle horizontal divider above the 3-column signature block
  doc.setDrawColor(238, 228, 214);
  doc.setLineWidth(0.6);
  doc.line(margin, footY - 82, pageW - margin, footY - 82);

  // LEFT: Authorized Signatory
  const resolvedAuthSig = quotation.authorized_signature || settings?.default_signature_url || '';
  if (resolvedAuthSig && String(resolvedAuthSig).startsWith('data:')) {
    try {
      doc.addImage(resolvedAuthSig, 'PNG', leftSigX + (sigW - 128) / 2, footY - 46, 128, 38, undefined, 'FAST');
    } catch {
      // Ignore invalid signature image gracefully
    }
  }
  doc.setDrawColor(200, 184, 166);
  doc.setLineWidth(0.8);
  doc.line(leftSigX, footY, leftSigX + sigW, footY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(20, 8, 0);
  doc.text(
    quotation.authorized_name
      ? `${quotation.authorized_name}`
      : `Authorized Signatory`,
    leftSigX + sigW / 2,
    footY + 13,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(125, 112, 100);
  doc.text(
    quotation.authorized_role
      ? `${quotation.authorized_role} · ${siteName}`
      : siteName,
    leftSigX + sigW / 2,
    footY + 23,
    { align: 'center' }
  );
  if (quotation.authorized_signed_at) {
    doc.text(
      `Signed: ${new Date(quotation.authorized_signed_at).toLocaleDateString()}`,
      leftSigX + sigW / 2,
      footY + 32,
      { align: 'center' }
    );
  }

  // CENTER: Official Company Seal / Stamp (strictly between Authorized & Client signatures)
  const sealSize = 72;
  const sealX = centerX - sealSize / 2;
  const sealY = footY - sealSize + 2;
  const resolvedStamp = quotation.company_stamp || settings?.default_stamp_url || '';
  if (resolvedStamp && String(resolvedStamp).startsWith('data:')) {
    try {
      doc.addImage(resolvedStamp, 'PNG', sealX, sealY, sealSize, sealSize, undefined, 'FAST');
    } catch {
      // Ignore invalid stamp image gracefully
    }
  } else {
    doc.setDrawColor(228, 214, 198);
    doc.setLineWidth(0.7);
    doc.circle(centerX, footY - 34, 30, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(180, 166, 150);
    doc.text('OFFICIAL', centerX, footY - 36, { align: 'center' });
    doc.text('SEAL', centerX, footY - 27, { align: 'center' });
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(145, 130, 114);
  doc.text('COMPANY SEAL', centerX, footY + 13, { align: 'center' });

  // RIGHT: Client Acceptance Signature
  if (quotation.client_signature && String(quotation.client_signature).startsWith('data:')) {
    try {
      doc.addImage(quotation.client_signature, 'PNG', rightSigX + (sigW - 128) / 2, footY - 46, 128, 38, undefined, 'FAST');
    } catch {
      // Ignore invalid image data gracefully
    }
  }
  doc.setDrawColor(
    quotation.client_signature ? 16 : 200,
    quotation.client_signature ? 185 : 184,
    quotation.client_signature ? 129 : 166
  );
  doc.setLineWidth(0.8);
  doc.line(rightSigX, footY, rightSigX + sigW, footY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(20, 8, 0);
  doc.text(
    quotation.client_signer_name
      ? `${quotation.client_signer_name}`
      : `Client Signature`,
    rightSigX + sigW / 2,
    footY + 13,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(
    quotation.client_signed_at ? 16 : 125,
    quotation.client_signed_at ? 145 : 112,
    quotation.client_signed_at ? 96 : 100
  );
  doc.text(
    quotation.client_signed_at
      ? `Approved: ${new Date(quotation.client_signed_at).toLocaleDateString()}`
      : 'Awaiting client signature',
    rightSigX + sigW / 2,
    footY + 23,
    { align: 'center' }
  );
  if (order?.client_name && !quotation.client_signer_name) {
    doc.setTextColor(125, 112, 100);
    doc.text(String(order.client_name).slice(0, 28), rightSigX + sigW / 2, footY + 32, { align: 'center' });
  }

  doc.setTextColor(125, 112, 100);
  doc.setFontSize(7.5);
  doc.text(
    `Thank you for choosing ${siteName}  •  Quote ${quotation.quote_number || ''}`,
    pageW / 2,
    pageH - 22,
    { align: 'center' }
  );

  const safeCode = String(quotation.quote_number || order?.order_code || 'quotation').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeCode}.pdf`;
  const blob = doc.output('blob');
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';

  return { doc, blob, base64, filename, totals };
}

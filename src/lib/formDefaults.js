export const INPUT_TYPES = [
  { value: 'cards', label: 'Selectable Cards', desc: 'Visual grid cards with icons & independent INR/USD pricing' },
  { value: 'multi_chips', label: 'Multi-Select Chips', desc: 'Feature toggles with independent INR/USD add-on cost' },
  { value: 'radio', label: 'Radio Choice List', desc: 'Single-choice list with optional INR/USD add-on' },
  { value: 'select', label: 'Dropdown Select', desc: 'Compact dropdown option list' },
  { value: 'budget_timeline', label: 'Budget Slider & Timeline', desc: 'Separate INR & USD ranges + timeline pills' },
  { value: 'file_upload', label: 'File Upload & URL', desc: 'Drag-and-drop files + reference URL' },
  { value: 'contact_group', label: 'Contact Details Block', desc: 'Customizable Name, Email, WhatsApp, Company, City, Country, Notes + extra fields' },
  { value: 'text', label: 'Short Text Input', desc: 'Single-line answer field' },
  { value: 'textarea', label: 'Long Textarea', desc: 'Multi-line description field' },
  { value: 'email', label: 'Email Input', desc: 'Validated email address field' },
  { value: 'phone', label: 'Phone / WhatsApp Input', desc: 'Validated phone number field' },
  { value: 'number', label: 'Number Input', desc: 'Numeric input with optional min/max' },
  { value: 'url', label: 'Website / URL Input', desc: 'Validated link input field' },
  { value: 'date', label: 'Date Picker', desc: 'Calendar date selection field' },
  { value: 'checkbox', label: 'Agreement Checkbox', desc: 'Single checkbox (e.g. Terms / NDA)' },
];

export const DEFAULT_CONTACT_FIELDS = [
  {
    key: 'contact_name',
    label: 'Full Name',
    type: 'text',
    placeholder: 'Your full name',
    enabled: true,
    required: true,
    locked: false,
  },
  {
    key: 'contact_email',
    label: 'Email Address',
    type: 'email',
    placeholder: 'you@company.com',
    enabled: true,
    required: true,
    locked: true, // Keeps order ownership securely bound to authenticated user email
  },
  {
    key: 'contact_phone',
    label: 'WhatsApp / Phone Number',
    type: 'phone',
    placeholder: '+91 98765 43210',
    enabled: true,
    required: true,
    locked: false,
  },
  {
    key: 'company_name',
    label: 'Business / Brand Name',
    type: 'text',
    placeholder: 'e.g. Your Shop, Clinic, or Company Name',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'client_city',
    label: 'City',
    type: 'text',
    placeholder: 'e.g. Kolkata / Mumbai / London',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'client_country',
    label: 'Country',
    type: 'text',
    placeholder: 'e.g. India / United States / UK',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'project_description',
    label: 'Project Description',
    type: 'textarea',
    placeholder: 'Briefly describe your business, products, or what you want to build...',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'project_notes',
    label: 'Additional Notes',
    type: 'textarea',
    placeholder: 'Any special requirements, launch dates, or questions...',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'competitor_websites',
    label: 'Competitor Websites',
    type: 'text',
    placeholder: 'e.g. https://example1.com, https://example2.com',
    enabled: true,
    required: false,
    locked: false,
  },
];

export const DEFAULT_BUDGET_OPTS = {
  show_budget: true,
  budget_label: 'Target Budget Range',
  // USD slider bounds (Independent international list)
  minBudget: 99,
  maxBudget: 10000,
  stepBudget: 50,
  defaultBudget: 499,
  // INR slider bounds (Independent Indian domestic list)
  minBudgetInr: 4000,
  maxBudgetInr: 400000,
  stepBudgetInr: 1000,
  defaultBudgetInr: 15000,
  show_timeline: true,
  timeline_label: 'Preferred Delivery Timeline',
  timeline_required: true,
  timelines: [
    '3–5 Days',
    '5–7 Days',
    '7–10 Days',
    '10–14 Days',
    '2 Weeks',
    '2–3 Weeks',
    '3–5 Weeks',
    '4–8 Weeks',
    'Flexible',
  ],
};

export const DEFAULT_UPLOAD_OPTS = {
  upload_enabled: true,
  upload_required: false,
  upload_label: 'Upload logo, design references, images, PDF documents, or project files',
  accepted: 'PDF, PNG, JPG, JPEG, SVG, or DOCX',
  maxSizeMB: 10,
  url_enabled: true,
  url_required: false,
  url_label: 'Reference Website URL',
  placeholder: 'https://your-reference-website.com',
};

export const LIST_OPTION_TYPES = ['cards', 'multi_chips', 'select', 'radio'];

/**
 * Independent INR price lookup for all 14 Stackyr Web packages.
 * NEVER computed via exchange-rate conversion from USD.
 */
export const DEFAULT_SERVICE_INR_MAP = {
  'starter-landing': 4999,
  'local-shop': 7999,
  'restaurant-cafe': 9999,
  'clinic-doctor': 11999,
  portfolio: 8999,
  'business-website': 14999,
  'corporate-website': 24999,
  'education-website': 17999,
  'ecommerce-starter': 24999,
  'ecommerce-pro': 44999,
  'booking-portal': 19999,
  'blog-cms': 19999,
  'website-redesign': 9999,
  'web-app-saas': 49999,
};

/**
 * Independent USD price lookup for all 14 Stackyr Web packages.
 */
export const DEFAULT_SERVICE_USD_MAP = {
  'starter-landing': 99,
  'local-shop': 149,
  'restaurant-cafe': 199,
  'clinic-doctor': 249,
  portfolio: 179,
  'business-website': 349,
  'corporate-website': 599,
  'education-website': 399,
  'ecommerce-starter': 599,
  'ecommerce-pro': 999,
  'booking-portal': 499,
  'blog-cms': 449,
  'website-redesign': 249,
  'web-app-saas': 1499,
};

/**
 * Authoritative package defaults & included-feature mapping for all 14 packages.
 * Ensures:
 *  - Default pages & timeline auto-fill when selecting a package
 *  - Included features display "Included · ₹0 / $0" and NEVER double-charge
 */
export const PACKAGE_DEFAULTS = {
  'starter-landing': {
    defaultPages: '1',
    defaultPagesLabel: '1 Page',
    defaultTimeline: '3–5 Days',
    includedFeatures: ['WhatsApp Integration', 'Analytics / Meta Pixel', 'Advanced SEO'],
    includedDisplay: ['WhatsApp CTA', 'Call CTA', 'Basic SEO'],
    disabledFeatureKeys: ['WhatsApp Integration'],
    includedCatalogue: '',
    customQuote: false,
  },
  'local-shop': {
    defaultPages: '3',
    defaultPagesLabel: '3 Pages',
    defaultTimeline: '5–7 Days',
    includedFeatures: ['WhatsApp Integration'],
    includedDisplay: ['Product Showcase (up to 20)', 'WhatsApp Enquiry', 'Google Maps'],
    disabledFeatureKeys: ['WhatsApp Integration'],
    includedCatalogue: 'Up to 20 products included',
    customQuote: false,
  },
  'restaurant-cafe': {
    defaultPages: '4',
    defaultPagesLabel: '4 Pages',
    defaultTimeline: '5–7 Days',
    includedFeatures: ['WhatsApp Integration'],
    includedDisplay: ['Digital Menu (up to 30 items)', 'WhatsApp Enquiry', 'Google Maps'],
    disabledFeatureKeys: ['WhatsApp Integration'],
    includedCatalogue: 'Up to 30 menu items included',
    customQuote: false,
  },
  'clinic-doctor': {
    defaultPages: '5',
    defaultPagesLabel: '5 Pages',
    defaultTimeline: '7–10 Days',
    includedFeatures: ['WhatsApp Integration'],
    includedDisplay: ['Doctor Profile', 'Appointment Enquiry', 'Google Maps'],
    disabledFeatureKeys: ['WhatsApp Integration'],
    includedCatalogue: '',
    customQuote: false,
  },
  portfolio: {
    defaultPages: '4',
    defaultPagesLabel: '4 Pages',
    defaultTimeline: '5–7 Days',
    includedFeatures: [],
    includedDisplay: ['Project Gallery', 'Resume Download', 'Contact Form'],
    disabledFeatureKeys: [],
    includedCatalogue: '',
    customQuote: false,
  },
  'business-website': {
    defaultPages: '5',
    defaultPagesLabel: '5 Pages',
    defaultTimeline: '10–14 Days',
    includedFeatures: ['WhatsApp Integration', 'Analytics / Meta Pixel'],
    includedDisplay: ['Contact Form', 'WhatsApp', 'Basic SEO', 'Analytics Setup'],
    disabledFeatureKeys: ['WhatsApp Integration', 'Analytics / Meta Pixel'],
    includedCatalogue: '',
    customQuote: false,
  },
  'corporate-website': {
    defaultPages: '10',
    defaultPagesLabel: '10 Pages',
    defaultTimeline: '2–3 Weeks',
    includedFeatures: ['Analytics / Meta Pixel', 'Advanced SEO', 'Blog Module'],
    includedDisplay: ['Analytics', 'Advanced SEO', 'CMS / Blog Section'],
    disabledFeatureKeys: ['Analytics / Meta Pixel', 'Advanced SEO'],
    includedCatalogue: '',
    customQuote: false,
  },
  'education-website': {
    defaultPages: '7',
    defaultPagesLabel: '7 Pages',
    defaultTimeline: '2 Weeks',
    includedFeatures: ['WhatsApp Integration'],
    includedDisplay: ['Course Catalogue', 'Admission Enquiry', 'WhatsApp Integration'],
    disabledFeatureKeys: ['WhatsApp Integration'],
    includedCatalogue: '',
    customQuote: false,
  },
  'ecommerce-starter': {
    defaultPages: '5',
    defaultPagesLabel: '5 Pages',
    defaultTimeline: '2–3 Weeks',
    includedFeatures: ['Payment Gateway', 'Admin Dashboard / CMS'],
    includedDisplay: ['Product Catalogue (up to 50)', 'Shopping Cart', 'Checkout', 'Basic Admin', 'Payment Integration'],
    disabledFeatureKeys: ['Payment Gateway', 'Admin Dashboard / CMS'],
    includedCatalogue: 'Up to 50 products included',
    customQuote: false,
  },
  'ecommerce-pro': {
    defaultPages: '10',
    defaultPagesLabel: '10 Pages',
    defaultTimeline: '3–5 Weeks',
    includedFeatures: ['Payment Gateway', 'Admin Dashboard / CMS', 'User Authentication', 'Advanced SEO'],
    includedDisplay: ['Product Catalogue (up to 250)', 'Shopping Cart', 'Checkout', 'Payment Integration', 'Inventory Management', 'Order Management', 'Customer Accounts'],
    disabledFeatureKeys: ['Payment Gateway', 'Admin Dashboard / CMS', 'User Authentication', 'Advanced SEO'],
    includedCatalogue: 'Up to 250 products included',
    customQuote: false,
  },
  'booking-portal': {
    defaultPages: '5',
    defaultPagesLabel: '5 Pages',
    defaultTimeline: '2–3 Weeks',
    includedFeatures: ['Booking Engine', 'Admin Dashboard / CMS', 'WhatsApp Integration'],
    includedDisplay: ['Booking Interface', 'Calendar', 'Basic Admin', 'WhatsApp Reminders'],
    disabledFeatureKeys: ['Booking Engine', 'Admin Dashboard / CMS', 'WhatsApp Integration'],
    includedCatalogue: '',
    customQuote: false,
  },
  'blog-cms': {
    defaultPages: '5',
    defaultPagesLabel: '5 Pages',
    defaultTimeline: '2–3 Weeks',
    includedFeatures: ['Blog Module', 'Admin Dashboard / CMS'],
    includedDisplay: ['CMS Editor', 'Blog Publishing', 'Categories'],
    disabledFeatureKeys: ['Blog Module', 'Admin Dashboard / CMS'],
    includedCatalogue: '',
    customQuote: false,
  },
  'website-redesign': {
    defaultPages: 'Existing scope',
    defaultPagesLabel: 'Existing scope',
    defaultTimeline: '7–14 Days',
    includedFeatures: [],
    includedDisplay: ['Responsive Upgrade', 'Basic Speed Optimization', 'SEO Preservation'],
    disabledFeatureKeys: [],
    includedCatalogue: '',
    customQuote: false,
  },
  'web-app-saas': {
    defaultPages: 'Custom',
    defaultPagesLabel: 'Custom scope',
    defaultTimeline: '4–8 Weeks',
    includedFeatures: [],
    includedDisplay: ['Only features explicitly included in the approved scope'],
    disabledFeatureKeys: [],
    includedCatalogue: '',
    customQuote: true,
  },
};

/**
 * Helper to check whether a step or option's conditional rule matches current answers.
 * Supports single value ("web-app-saas") OR comma-separated values ("local-shop,restaurant-cafe,ecommerce-starter,ecommerce-pro").
 */
export function matchesConditionValue(actualValue, expectedRule) {
  if (!expectedRule) return Boolean(actualValue);
  const allowed = String(expectedRule)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  if (Array.isArray(actualValue)) {
    return actualValue.some((v) => allowed.includes(String(v)));
  }
  return allowed.includes(String(actualValue || '').trim());
}

export function filterOptionsForProject(options, projectType) {
  if (!Array.isArray(options)) return [];
  return options.filter((opt) => {
    if (!opt?.show_for) return true;
    const list = Array.isArray(opt.show_for)
      ? opt.show_for.map(String)
      : String(opt.show_for).split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) return true;
    return list.includes(String(projectType || ''));
  });
}

/**
 * Resolves an option's independent numeric amount for the active currency ('INR' | 'USD').
 * Never converts INR <-> USD using exchange rates when explicit values exist.
 */
export function getOptionAmount(opt, currency = 'INR', rate = 85, mode = 'auto') {
  if (!opt || typeof opt !== 'object') return 0;
  const isCost = mode === 'cost' || (mode === 'auto' && ('cost_inr' in opt || 'cost_usd' in opt || 'cost' in opt));
  const inrKey = isCost ? 'cost_inr' : 'price_inr';
  const usdKey = isCost ? 'cost_usd' : 'price_usd';
  const legacyKey = isCost ? 'cost' : 'price';

  if (currency === 'INR') {
    const explicitInr = opt[inrKey];
    if (explicitInr !== undefined && explicitInr !== null && explicitInr !== '') {
      return Number(explicitInr) || 0;
    }
    const baseUsd = Number(opt[usdKey] ?? opt[legacyKey] ?? 0);
    return baseUsd > 0 ? Math.round(baseUsd * (Number(rate) || 85)) : 0;
  }

  const explicitUsd = opt[usdKey];
  if (explicitUsd !== undefined && explicitUsd !== null && explicitUsd !== '') {
    return Number(explicitUsd) || 0;
  }
  return Number(opt[legacyKey] ?? 0);
}

/**
 * Resolves a package's independent base price for 'INR' or 'USD'.
 * Uses explicit Supabase columns (base_price_inr / base_price) first, then catalogue maps.
 * Never multiplies INR <-> USD by exchange rate when package price exists.
 */
export function getServiceDisplayPrice(service, currency = 'INR', rate = 85) {
  if (!service) return 0;
  if (currency === 'INR') {
    if (service.base_price_inr !== undefined && service.base_price_inr !== null && Number(service.base_price_inr) > 0) {
      return Number(service.base_price_inr);
    }
    if (service.slug && DEFAULT_SERVICE_INR_MAP[service.slug]) {
      return DEFAULT_SERVICE_INR_MAP[service.slug];
    }
    return Math.round((Number(service.base_price) || 0) * (Number(rate) || 85));
  }
  if (service.base_price !== undefined && service.base_price !== null && Number(service.base_price) > 0) {
    return Number(service.base_price);
  }
  if (service.slug && DEFAULT_SERVICE_USD_MAP[service.slug]) {
    return DEFAULT_SERVICE_USD_MAP[service.slug];
  }
  return 0;
}

export function getServicePriceLabel(service, currency = 'INR', rate = 85) {
  const amt = getServiceDisplayPrice(service, currency, rate);
  const sym = currency === 'INR' ? '₹' : '$';
  const formatted = currency === 'INR'
    ? Math.round(amt).toLocaleString('en-IN')
    : Math.round(amt).toLocaleString('en-US');
  const isCustom = PACKAGE_DEFAULTS[service?.slug]?.customQuote || service?.slug === 'web-app-saas';
  return isCustom ? `Starting from ${sym}${formatted}` : `Starting at ${sym}${formatted}`;
}

export function getNormalizedContactFields(options) {
  const fields = options && !Array.isArray(options) && Array.isArray(options.fields)
    ? options.fields
    : null;
  if (fields && fields.length > 0) return fields;
  return DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f }));
}

export function defaultOptionsForType(type) {
  if (type === 'cards') {
    return [
      { value: 'option_1', label: 'Option 1', desc: 'Describe this choice...', icon: 'Globe', price: 349, price_usd: 349, price_inr: 14999, fullWidth: false },
      { value: 'option_2', label: 'Option 2', desc: 'Describe this choice...', icon: 'Sparkles', price: 599, price_usd: 599, price_inr: 24999, fullWidth: false },
    ];
  }
  if (type === 'multi_chips') {
    return [
      { value: 'Feature A', label: 'Feature A', icon: 'Zap', cost: 99, cost_usd: 99, cost_inr: 3000 },
      { value: 'Feature B', label: 'Feature B', icon: 'ShieldCheck', cost: 149, cost_usd: 149, cost_inr: 5000 },
    ];
  }
  if (type === 'radio') {
    return [
      { value: 'choice_1', label: 'Choice 1', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'choice_2', label: 'Choice 2', desc: '', price: 0, price_usd: 0, price_inr: 0 },
    ];
  }
  if (type === 'select') {
    return [
      { value: 'choice_1', label: 'Choice 1', desc: '' },
      { value: 'choice_2', label: 'Choice 2', desc: '' },
    ];
  }
  if (type === 'budget_timeline') return { ...DEFAULT_BUDGET_OPTS, timelines: [...DEFAULT_BUDGET_OPTS.timelines] };
  if (type === 'file_upload') return { ...DEFAULT_UPLOAD_OPTS };
  if (type === 'contact_group') return { fields: DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f })) };
  if (type === 'checkbox') return { checkbox_label: 'I confirm the details above are accurate.' };
  if (type === 'number') return { placeholder: 'Enter a number', min: '', max: '' };
  if (type === 'email') return { placeholder: 'you@company.com' };
  if (type === 'phone') return { placeholder: '+91 98765 43210' };
  if (type === 'url') return { placeholder: 'https://example.com' };
  if (type === 'date') return { placeholder: '' };
  if (type === 'text' || type === 'textarea') return { placeholder: 'Type your answer...' };
  return {};
}

/**
 * Exact 14-Package Web-Only Service Catalogue for Stackyr Web.
 * Uses only existing Supabase `services` columns (no DB migration required).
 * Extended metadata (target audience, excluded items, recommended stack) is stored cleanly inside `full_desc`.
 */
export const PRO_WEB_SERVICES = [
  // CATEGORY A — Affordable Small Business Websites
  {
    slug: 'starter-landing',
    title: 'Starter Landing Page',
    category: 'websites',
    short_desc: 'A simple, professional landing page for individuals and small businesses looking to establish an online presence.',
    full_desc:
      'Get your business online with a clean and mobile-friendly single-page website designed to introduce your services and generate enquiries.\n\nIncluded Pages: 1\nTarget Audience: Small businesses, new startups, freelancers, individual service providers, new local businesses.\nExcluded: Admin dashboard, advanced CMS, online payments, e-commerce functionality, custom booking engine.\nNote: One-time development charge. Domain registration, hosting subscriptions, renewals, paid plugins, third-party APIs, and applicable taxes are excluded.',
    icon: 'Zap',
    base_price: 99,
    base_price_inr: 4999,
    timeline: '3–5 Days',
    features: [
      'Customizable single landing page',
      'Hero, business intro & services',
      'WhatsApp & direct call buttons',
      'Google Maps link & contact section',
      'Mobile responsive design',
      'Basic on-page SEO',
    ],
    is_featured: true,
    is_active: true,
    sort_order: 1,
  },
  {
    slug: 'local-shop',
    title: 'Local Shop Website',
    category: 'websites',
    short_desc: 'An affordable website for local retail stores and small shops.',
    full_desc:
      'Affordable retail showcase website featuring up to 20 products, product categories, opening hours, Google Maps, and instant WhatsApp product enquiries.\n\nIncluded Pages: 3 | Included Catalogue: Up to 20 products\nTarget Audience: Grocery shops, clothing stores, electronics shops, mobile shops, bakeries, gift shops, small retailers.\nExcluded: Shopping cart, online payment, automatic inventory management, customer accounts.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'ShoppingBag',
    base_price: 149,
    base_price_inr: 7999,
    timeline: '5–7 Days',
    features: [
      'Homepage, About & Product Showcase',
      'Up to 20 products with images',
      'Product categories',
      'WhatsApp enquiries & direct calling',
      'Google Maps & opening hours',
      'Basic local SEO & responsive UI',
    ],
    is_featured: true,
    is_active: true,
    sort_order: 2,
  },
  {
    slug: 'restaurant-cafe',
    title: 'Restaurant & Cafe Website',
    category: 'websites',
    short_desc: 'A beautiful online presence for restaurants, cafes, bakeries, and cloud kitchens.',
    full_desc:
      'Appetizing digital presence with a categorized food menu (up to 30 items), pricing, photo gallery, WhatsApp order enquiry, table booking enquiry, and Google Maps.\n\nIncluded Pages: 4 | Included Menu: Up to 30 items\nTarget Audience: Small restaurants, cafes, food stalls, bakeries, cloud kitchens.\nExcluded: Automated restaurant POS, delivery partner integration, advanced online ordering system, payment settlement system.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'Coffee',
    base_price: 199,
    base_price_inr: 9999,
    timeline: '5–7 Days',
    features: [
      'Restaurant homepage & photo gallery',
      'Digital menu (up to 30 items)',
      'Food categories & item pricing',
      'WhatsApp order & table enquiry',
      'Opening hours & Google Maps',
      'Responsive design & basic SEO',
    ],
    is_featured: true,
    is_active: true,
    sort_order: 3,
  },
  {
    slug: 'clinic-doctor',
    title: 'Clinic & Doctor Website',
    category: 'websites',
    short_desc: 'A professional online presence for doctors, clinics, dentists, and healthcare service providers.',
    full_desc:
      'Trust-building healthcare website showcasing doctor profiles, qualifications, treatments, consultation timings, appointment enquiry form, WhatsApp contact, and patient testimonials.\n\nIncluded Pages: 5\nTarget Audience: Private doctors, small clinics, dental clinics, physiotherapists, diagnostic centres.\nExcluded: Hospital management system, electronic medical records, patient portal, online prescription system, advanced appointment automation.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'Stethoscope',
    base_price: 249,
    base_price_inr: 11999,
    timeline: '7–10 Days',
    features: [
      'Clinic homepage & doctor profile',
      'Qualifications & treatments list',
      'Consultation timings & Google Maps',
      'Appointment enquiry & WhatsApp',
      'Patient testimonials',
      'Responsive UI & basic local SEO',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 4,
  },

  // CATEGORY B — Professional Business Websites
  {
    slug: 'portfolio',
    title: 'Portfolio Website',
    category: 'websites',
    short_desc: 'Showcase your work, skills, resume, and personal brand online.',
    full_desc:
      'Editorial personal brand and portfolio website with project galleries, resume download, testimonials, contact form, and social media links.\n\nIncluded Pages: 4\nTarget Audience: Freelancers, designers, developers, photographers, artists, personal brands.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'Sparkles',
    base_price: 179,
    base_price_inr: 8999,
    timeline: '5–7 Days',
    features: [
      'Personal intro, About & Skills',
      'Project portfolio & photo gallery',
      'Resume download & testimonials',
      'Contact form & social media links',
      'Responsive design & basic SEO',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 5,
  },
  {
    slug: 'business-website',
    title: 'Business Website',
    category: 'websites',
    short_desc: 'Complete 5-page website for growing businesses, agencies, and consultants.',
    full_desc:
      'Professional multi-page website built with custom branding, enquiry form, WhatsApp integration, Google Maps, analytics setup, and on-page SEO.\n\nIncluded Pages: 5\nTarget Audience: Growing businesses, professional service providers, agencies, consultants, local companies.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'Globe',
    base_price: 349,
    base_price_inr: 14999,
    timeline: '10–14 Days',
    features: [
      'Homepage, About, Services & Contact',
      'Custom branding & responsive design',
      'Enquiry form & WhatsApp integration',
      'Google Maps & analytics setup',
      'Basic on-page SEO',
    ],
    is_featured: true,
    is_active: true,
    sort_order: 6,
  },
  {
    slug: 'corporate-website',
    title: 'Corporate Website',
    category: 'websites',
    short_desc: 'Premium 10-page custom website for established companies and organisations.',
    full_desc:
      'Full-featured corporate platform with custom UI, team & department profiles, case studies, CMS-powered news/blog, enquiry management, analytics, advanced SEO, and schema markup.\n\nIncluded Pages: 10\nTarget Audience: Established companies, corporate organisations, manufacturing businesses, professional agencies.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'Building2',
    base_price: 599,
    base_price_inr: 24999,
    timeline: '2–3 Weeks',
    features: [
      'Premium custom UI (up to 10 pages)',
      'Company, team & department profiles',
      'Case studies & CMS news/blog',
      'Enquiry management & analytics',
      'Advanced SEO & schema config',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 7,
  },
  {
    slug: 'education-website',
    title: 'Education & Coaching Website',
    category: 'websites',
    short_desc: 'Dedicated website for coaching centres, training institutes, and tutors.',
    full_desc:
      'Structured institute website featuring course catalogues, faculty profiles, batch timings, admission enquiries, results showcase, notice board, PDF downloads, and gallery.\n\nIncluded Pages: 7\nTarget Audience: Coaching centres, training institutes, educational organisations, private tutors, skill development centres.\nExcluded: Full LMS, online examination system, automated student management, video course subscription platform.\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'GraduationCap',
    base_price: 399,
    base_price_inr: 17999,
    timeline: '2 Weeks',
    features: [
      'Institute homepage & course catalogue',
      'Faculty profiles & batch info',
      'Admission enquiry & notice board',
      'Results section & PDF downloads',
      'Gallery & WhatsApp integration',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 8,
  },

  // CATEGORY C — Advanced Web Solutions
  {
    slug: 'ecommerce-starter',
    title: 'E-Commerce Starter',
    category: 'ecommerce',
    short_desc: 'Launch your online store with up to 50 products, cart, checkout, and payment gateway.',
    full_desc:
      'Ready-to-sell e-commerce store featuring product catalogue (up to 50 products), shopping cart, secure checkout, payment gateway integration, basic admin dashboard, order management, and email order notifications.\n\nIncluded Pages: 5 | Included Products: Up to 50\nNote: One-time development charge. Domain, hosting, payment gateway transaction fees, and applicable taxes are separate.',
    icon: 'ShoppingBag',
    base_price: 599,
    base_price_inr: 24999,
    timeline: '2–3 Weeks',
    features: [
      'Product catalogue (up to 50 products)',
      'Shopping cart & payment gateway',
      'Basic admin & order management',
      'Email order notifications',
      'Responsive UI & basic SEO',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 9,
  },
  {
    slug: 'ecommerce-pro',
    title: 'E-Commerce Professional',
    category: 'ecommerce',
    short_desc: 'Advanced online store with up to 250 products, inventory, coupons, tracking & invoices.',
    full_desc:
      'Complete growth e-commerce platform including everything in Starter plus advanced product filters, inventory management, customer accounts, coupon & discount management, order tracking, invoice generation, advanced admin dashboard, and advanced SEO.\n\nIncluded Pages: 10 | Included Products: Up to 250\nNote: One-time development charge. Domain, hosting, gateway fees, and applicable taxes are separate.',
    icon: 'Store',
    base_price: 999,
    base_price_inr: 44999,
    timeline: '3–5 Weeks',
    features: [
      'Everything in Starter (up to 250 products)',
      'Advanced filters & inventory management',
      'Customer accounts & coupon system',
      'Order tracking & invoice generation',
      'Advanced admin & SEO setup',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 10,
  },
  {
    slug: 'booking-portal',
    title: 'Booking & Appointment Portal',
    category: 'webapps',
    short_desc: 'Online booking portal with availability calendar, admin controls & WhatsApp reminders.',
    full_desc:
      'Full booking web portal with interactive availability calendar, appointment enquiries, booking status management, admin controls, email notifications, and WhatsApp reminders.\n\nIncluded Pages: 5\nNote: One-time development charge. Domain, hosting, WhatsApp API fees, and applicable taxes are separate.',
    icon: 'Calendar',
    base_price: 499,
    base_price_inr: 19999,
    timeline: '2–3 Weeks',
    features: [
      'Booking interface & calendar',
      'Admin controls & status management',
      'Email notifications',
      'WhatsApp reminders',
      'Responsive design',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 11,
  },
  {
    slug: 'blog-cms',
    title: 'Blog & CMS Website',
    category: 'cms',
    short_desc: 'Content-first website with CMS editor, publishing, categories, search & newsletter.',
    full_desc:
      'Fast publishing website featuring content management system, rich admin editor, categories and tags, search, image management, SEO metadata, and newsletter integration.\n\nIncluded Pages: 5\nNote: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.',
    icon: 'FileText',
    base_price: 449,
    base_price_inr: 19999,
    timeline: '2–3 Weeks',
    features: [
      'CMS & rich admin editor',
      'Blog publishing, categories & tags',
      'Search & image management',
      'SEO metadata & newsletter',
      'Responsive design',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 12,
  },
  {
    slug: 'website-redesign',
    title: 'Website Redesign',
    category: 'redesign',
    short_desc: 'Modernize your existing website with fresh UI, speed optimization & SEO preservation.',
    full_desc:
      'Comprehensive UI refresh of your existing website including site audit, responsive layout, speed optimization, SEO preservation, and improved navigation.\n\nIncluded Pages: Existing scope\nNote: Existing website migration, extensive backend redevelopment, and complex integrations require custom quotation. Domain, hosting, and taxes are separate.',
    icon: 'Wand2',
    base_price: 249,
    base_price_inr: 9999,
    timeline: '7–14 Days',
    features: [
      'Existing website audit & UI redesign',
      'Responsive layout & better UX',
      'Speed optimization',
      'SEO preservation & navigation',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 13,
  },
  {
    slug: 'web-app-saas',
    title: 'Custom Web App / SaaS',
    category: 'webapps',
    short_desc: 'Starting from ₹49,999 / $1,499 — custom dashboards, auth, APIs & SaaS platforms.',
    full_desc:
      'Tailored full-stack web application or SaaS platform scoped through custom quotation. Potential modules include authentication, user roles, admin dashboard, database integration, API development, custom workflows, SaaS architecture, deployment, and security implementation.\n\nPricing: Starting from ₹49,999 / $1,499 (final quote determined by approved project scope).\nNote: Domain, cloud hosting, third-party APIs, and applicable taxes are separate.',
    icon: 'Boxes',
    base_price: 1499,
    base_price_inr: 49999,
    timeline: '4–8 Weeks',
    features: [
      'Auth, user roles & admin dashboard',
      'Database & API development',
      'Custom workflows & SaaS architecture',
      'Cloud deployment & security',
    ],
    is_featured: false,
    is_active: true,
    sort_order: 14,
  },
];

/**
 * Exact 14-Step Dynamic Requirement Form connected 1:1 to all 14 Stackyr Web packages.
 * Uses independent INR & USD prices on every option — ZERO exchange-rate conversion.
 */
export const PRO_WEB_FORM_STEPS = [
  {
    step_key: 'project_type',
    step_order: 1,
    prompt: 'What type of website or web application are you looking to build?',
    helper_text: 'Choose a package to prefill included pages, delivery timeline & live pricing.',
    input_type: 'cards',
    options: PRO_WEB_SERVICES.map((srv) => ({
      value: srv.slug,
      label: srv.title,
      desc: srv.short_desc,
      icon: srv.icon,
      category: srv.category,
      timeline: srv.timeline,
      included_pages: PACKAGE_DEFAULTS[srv.slug]?.defaultPages || '',
      is_custom_quote: Boolean(PACKAGE_DEFAULTS[srv.slug]?.customQuote),
      price: srv.base_price,
      price_usd: srv.base_price,
      price_inr: srv.base_price_inr,
    })),
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'business_goal',
    step_order: 2,
    prompt: 'What is the primary goal of your website?',
    helper_text: 'Helps us tailor conversion flows and calls to action.',
    input_type: 'radio',
    options: [
      { value: 'Generate More Leads', label: 'Generate More Leads', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Increase Sales', label: 'Increase Sales', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Build Brand Identity', label: 'Build Brand Identity', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Online Booking', label: 'Online Booking', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Showcase Products / Services', label: 'Showcase Products / Services', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Build a Web Application', label: 'Build a Web Application', desc: '', price: 0, price_usd: 0, price_inr: 0 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'pages_scope',
    step_order: 3,
    prompt: 'Do you need any additional pages beyond your package?',
    helper_text: 'Pages already included in your selected package are free (₹0 / $0).',
    input_type: 'cards',
    options: [
      { value: 'included', label: 'Included Package Pages', desc: 'Use the exact page count included in your chosen package.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'extra-1-3', label: '1–3 Extra Pages', desc: 'Add up to 3 extra custom pages.', icon: 'FileText', price: 49, price_usd: 49, price_inr: 1500 },
      { value: 'extra-4-5', label: '4–5 Extra Pages', desc: 'Add 4 to 5 extra sections or pages.', icon: 'Layers', price: 89, price_usd: 89, price_inr: 3000 },
      { value: 'extra-6-10', label: '6–10 Extra Pages', desc: 'Ideal for larger service or corporate sites.', icon: 'LayoutGrid', price: 149, price_usd: 149, price_inr: 6000 },
      { value: 'extra-11-20', label: '11–20 Extra Pages', desc: 'Multi-department or large content sites.', icon: 'Boxes', price: 299, price_usd: 299, price_inr: 12000 },
      { value: 'extra-20-plus', label: '20+ Extra Pages', desc: 'Requires custom quotation based on sitemap.', icon: 'Database', price: 0, price_usd: 0, price_inr: 0, custom_quote: true, fullWidth: true },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'preferred_stack',
    step_order: 4,
    prompt: 'Do you have a preferred platform or technology?',
    helper_text: 'All choices below are included at ₹0 / $0 — choose freely.',
    input_type: 'radio',
    options: [
      { value: 'Recommend Best Technology', label: 'Recommend Best Technology', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'React / Next.js', label: 'React / Next.js', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'WordPress', label: 'WordPress', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Shopify', label: 'Shopify', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Webflow', label: 'Webflow', desc: '', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Custom Technology Stack', label: 'Custom Technology Stack', desc: '', price: 0, price_usd: 0, price_inr: 0 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'catalogue_scope',
    step_order: 5,
    prompt: 'How many products or menu items do you need uploaded?',
    helper_text: 'Items already included in your package are never charged twice.',
    input_type: 'cards',
    options: [
      // Local Shop (up to 20 included)
      { value: 'local-up-to-20', show_for: 'local-shop', label: 'Up to 20 products (Included)', desc: 'Included in Local Shop Website.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'local-21-50', show_for: 'local-shop', label: '21–50 products', desc: 'Extra product entries & images.', icon: 'ShoppingBag', price: 49, price_usd: 49, price_inr: 1500 },
      { value: 'local-51-100', show_for: 'local-shop', label: '51–100 products', desc: 'Extended local catalogue setup.', icon: 'LayoutGrid', price: 89, price_usd: 89, price_inr: 3000 },
      { value: 'local-100-plus', show_for: 'local-shop', label: '100+ products', desc: 'Requires custom quotation.', icon: 'Database', price: 0, price_usd: 0, price_inr: 0, custom_quote: true },

      // Restaurant & Cafe (up to 30 included)
      { value: 'rest-up-to-30', show_for: 'restaurant-cafe', label: 'Up to 30 menu items (Included)', desc: 'Included in Restaurant & Cafe Website.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'rest-31-60', show_for: 'restaurant-cafe', label: '31–60 menu items', desc: 'Extra dishes, photos & pricing.', icon: 'Coffee', price: 49, price_usd: 49, price_inr: 1500 },
      { value: 'rest-60-plus', show_for: 'restaurant-cafe', label: '60+ menu items', desc: 'Requires custom quotation.', icon: 'Database', price: 0, price_usd: 0, price_inr: 0, custom_quote: true, fullWidth: true },

      // E-Commerce Starter (up to 50 included)
      { value: 'ecom-s-up-to-50', show_for: 'ecommerce-starter', label: 'Up to 50 products (Included)', desc: 'Included in E-Commerce Starter.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'ecom-s-51-250', show_for: 'ecommerce-starter', label: '51–250 products', desc: 'Expanded catalogue upload.', icon: 'ShoppingBag', price: 149, price_usd: 149, price_inr: 5000 },
      { value: 'ecom-s-251-500', show_for: 'ecommerce-starter', label: '251–500 products', desc: 'Medium catalogue & categories.', icon: 'LayoutGrid', price: 249, price_usd: 249, price_inr: 10000 },
      { value: 'ecom-s-500-plus', show_for: 'ecommerce-starter', label: '500+ products / bulk import', desc: 'CSV bulk import & setup.', icon: 'Database', price: 399, price_usd: 399, price_inr: 15000 },

      // E-Commerce Professional (up to 250 included)
      { value: 'ecom-p-up-to-250', show_for: 'ecommerce-pro', label: 'Up to 250 products (Included)', desc: 'Included in E-Commerce Professional.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'ecom-p-251-500', show_for: 'ecommerce-pro', label: '251–500 products', desc: 'Extra catalogue expansion.', icon: 'ShoppingBag', price: 149, price_usd: 149, price_inr: 5000 },
      { value: 'ecom-p-501-1000', show_for: 'ecommerce-pro', label: '501–1,000 products', desc: 'Large multi-category catalogue.', icon: 'LayoutGrid', price: 249, price_usd: 249, price_inr: 10000 },
      { value: 'ecom-p-1000-plus', show_for: 'ecommerce-pro', label: '1,000+ products', desc: 'Requires custom quotation.', icon: 'Database', price: 0, price_usd: 0, price_inr: 0, custom_quote: true },
    ],
    depends_on_key: 'project_type',
    depends_on_value: 'local-shop,restaurant-cafe,ecommerce-starter,ecommerce-pro',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'design_status',
    step_order: 6,
    prompt: 'What level of design customization do you need?',
    helper_text: 'Standard package design is included at ₹0 / $0.',
    input_type: 'cards',
    options: [
      { value: 'Standard Package Design', label: 'Standard Package Design', desc: 'Professional predefined layout customised to the business.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Custom UI/UX Design', label: 'Custom UI/UX Design', desc: 'Custom visual design and tailored page layouts.', icon: 'Palette', price: 99, price_usd: 99, price_inr: 3000 },
      { value: 'Premium Brand Kit + UI/UX', label: 'Premium Brand Kit + UI/UX', desc: 'Visual identity refinement, typography, colour system and custom UI/UX.', icon: 'Wand2', price: 179, price_usd: 179, price_inr: 6000, fullWidth: true },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'design_vibe',
    step_order: 7,
    prompt: 'Which visual style fits your brand best?',
    helper_text: 'All styles are included at ₹0 / $0.',
    input_type: 'cards',
    options: [
      { value: 'Minimal & Clean', label: 'Minimal & Clean', desc: 'Crisp spacing and effortless readability.', icon: 'Sparkles', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Modern & Professional', label: 'Modern & Professional', desc: 'Polished layout designed for credibility.', icon: 'Briefcase', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Premium Dark', label: 'Premium Dark', desc: 'High-contrast dark surfaces with bold accents.', icon: 'Moon', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Liquid Glass', label: 'Liquid Glass', desc: 'Frosted translucent cards and soft gradients.', icon: 'Layers', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Creative & Colorful', label: 'Creative & Colorful', desc: 'Vibrant visual energy for standout brands.', icon: 'Palette', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Corporate Trust', label: 'Corporate Trust', desc: 'Structured enterprise-ready hierarchy.', icon: 'Building2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Elegant & Luxury', label: 'Elegant & Luxury', desc: 'Refined editorial typography and calm balance.', icon: 'Award', price: 0, price_usd: 0, price_inr: 0, fullWidth: true },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'core_features',
    step_order: 8,
    prompt: 'Select any additional features you want to add',
    helper_text: 'Features already included in your package show "Included · ₹0 / $0" and are never charged twice.',
    input_type: 'multi_chips',
    options: [
      { value: 'Admin Dashboard / CMS', label: 'Admin Dashboard / CMS', icon: 'ShieldCheck', cost: 149, cost_usd: 149, cost_inr: 5000 },
      { value: 'Payment Gateway', label: 'Payment Gateway', icon: 'CreditCard', cost: 99, cost_usd: 99, cost_inr: 3000 },
      { value: 'User Authentication', label: 'User Authentication', icon: 'KeyRound', cost: 99, cost_usd: 99, cost_inr: 3000 },
      { value: 'WhatsApp Integration', label: 'WhatsApp Integration', icon: 'MessageCircle', cost: 29, cost_usd: 29, cost_inr: 500 },
      { value: 'Booking Engine', label: 'Booking Engine', icon: 'Calendar', cost: 179, cost_usd: 179, cost_inr: 5000 },
      { value: 'AI Chatbot', label: 'AI Chatbot', icon: 'Bot', cost: 249, cost_usd: 249, cost_inr: 8000 },
      { value: 'Blog Module', label: 'Blog Module', icon: 'FileText', cost: 99, cost_usd: 99, cost_inr: 3000 },
      { value: 'Multi-language Support', label: 'Multi-language Support', icon: 'Globe', cost: 99, cost_usd: 99, cost_inr: 3000 },
      { value: 'Email / CRM Integration', label: 'Email / CRM Integration', icon: 'Mail', cost: 149, cost_usd: 149, cost_inr: 4000 },
      { value: 'Analytics / Meta Pixel', label: 'Analytics / Meta Pixel', icon: 'BarChart3', cost: 39, cost_usd: 39, cost_inr: 1000 },
      { value: 'API / Webhook Integration', label: 'API / Webhook Integration', icon: 'Code2', cost: 149, cost_usd: 149, cost_inr: 3000 },
      { value: 'Advanced SEO', label: 'Advanced SEO', icon: 'Search', cost: 99, cost_usd: 99, cost_inr: 2500 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'advanced_architecture',
    step_order: 9,
    prompt: 'Do you need any advanced architecture upgrade?',
    helper_text: 'Additional charges apply only if not already included in your selected package.',
    input_type: 'cards',
    options: [
      // E-Commerce
      { value: 'ecom-basic', show_for: 'ecommerce-starter,ecommerce-pro', label: 'Basic Store Architecture', desc: 'Included in your selected E-Commerce package.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'ecom-inventory', show_for: 'ecommerce-starter', label: 'Advanced Inventory', desc: 'Low-stock alerts, SKUs & variant tracking.', icon: 'Boxes', price: 99, price_usd: 99, price_inr: 3000 },
      { value: 'ecom-inventory-included', show_for: 'ecommerce-pro', label: 'Advanced Inventory (Included)', desc: 'Already included in E-Commerce Professional.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'ecom-multivendor', show_for: 'ecommerce-starter,ecommerce-pro', label: 'Multi-vendor System', desc: 'Vendor dashboards, payouts & commission rules.', icon: 'Store', price: 399, price_usd: 399, price_inr: 15000, fullWidth: true },

      // Booking
      { value: 'booking-basic', show_for: 'booking-portal', label: 'Basic Booking System', desc: 'Included in Booking & Appointment Portal.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'booking-staff', show_for: 'booking-portal', label: 'Multiple Staff / Providers', desc: 'Assign bookings across multiple team members.', icon: 'Users', price: 99, price_usd: 99, price_inr: 3000 },
      { value: 'booking-calendar', show_for: 'booking-portal', label: 'Advanced Calendar', desc: 'Recurring slots, buffers & sync rules.', icon: 'Calendar', price: 99, price_usd: 99, price_inr: 3000 },

      // SaaS
      { value: 'saas-single', show_for: 'web-app-saas', label: 'Single Tenant MVP', desc: 'Included in agreed base scope.', icon: 'User', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'saas-multi', show_for: 'web-app-saas', label: 'Multi-Tenant Architecture', desc: 'Isolated workspaces, org billing & roles.', icon: 'Building2', price: 299, price_usd: 299, price_inr: 12000 },
      { value: 'saas-team', show_for: 'web-app-saas', label: 'Team Workspace', desc: 'Team invites, role permissions & shared views.', icon: 'Users', price: 199, price_usd: 199, price_inr: 8000 },

      // Clinic
      { value: 'clinic-basic', show_for: 'clinic-doctor', label: 'Basic Appointment Enquiry', desc: 'Included in Clinic & Doctor Website.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'clinic-workflow', show_for: 'clinic-doctor', label: 'Advanced Booking Workflow', desc: 'Automated slot confirmation & follow-up alerts.', icon: 'Calendar', price: 99, price_usd: 99, price_inr: 3000 },
    ],
    depends_on_key: 'project_type',
    depends_on_value: 'ecommerce-starter,ecommerce-pro,booking-portal,web-app-saas,clinic-doctor',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'content_status',
    step_order: 10,
    prompt: 'Who is providing website text and content?',
    helper_text: 'Choose whether you already have copy ready or need help polishing/writing it.',
    input_type: 'radio',
    options: [
      { value: 'Content Ready', label: 'Content Ready', desc: 'Client provides all text and images.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Content Polishing', label: 'Content Polishing', desc: 'Improve and organise client-provided content.', price: 49, price_usd: 49, price_inr: 1500 },
      { value: 'Full SEO Copywriting', label: 'Full SEO Copywriting', desc: 'Create original page copy and search-friendly content.', price: 129, price_usd: 129, price_inr: 4000 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'domain_hosting',
    step_order: 11,
    prompt: 'How would you like to handle domain & hosting setup?',
    helper_text: 'Domain registration, hosting subscriptions, renewals & business email are billed separately at actual provider cost.',
    input_type: 'radio',
    options: [
      { value: 'Client Managed', label: 'Client Managed', desc: 'You manage domain & hosting; we deploy cleanly.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Hosting Setup', label: 'Hosting Setup', desc: 'One-time deployment, DNS & SSL setup (where supported).', price: 29, price_usd: 29, price_inr: 999 },
      { value: 'Hosting Setup + Configuration', label: 'Hosting Setup + Configuration', desc: 'Deployment, DNS, SSL, CDN & performance config.', price: 49, price_usd: 49, price_inr: 1500 },
      { value: 'Business Hosting Setup', label: 'Business Hosting Setup', desc: 'Cloud setup, backups, staging & monitoring config.', price: 99, price_usd: 99, price_inr: 3000 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'budget_timeline',
    step_order: 12,
    prompt: 'What is your preferred budget range & delivery timeline?',
    helper_text: 'Your package timeline is preselected. Urgent delivery is evaluated and quoted manually (no automatic rush charge).',
    input_type: 'budget_timeline',
    options: { ...DEFAULT_BUDGET_OPTS, timelines: [...DEFAULT_BUDGET_OPTS.timelines] },
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'reference_assets',
    step_order: 13,
    prompt: 'Share any reference website URLs, logos, or project files',
    helper_text: 'Optional — upload PDF, PNG, JPG, JPEG, SVG, or DOCX (max 10 MB per file).',
    input_type: 'file_upload',
    options: { ...DEFAULT_UPLOAD_OPTS },
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'contact_details',
    step_order: 14,
    prompt: 'Where should we send your estimate & official quotation?',
    helper_text: 'Required fields help us reach you quickly with your Order ID and formal quote.',
    input_type: 'contact_group',
    options: { fields: DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f })) },
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
];

/**
 * SINGLE SOURCE OF TRUTH for Order Studio pricing, Live Summary (desktop & mobile),
 * Order Submit payload, and Auto-Itemized PDF Quotations.
 *
 * Formula (PART 7):
 * Estimated Total =
 *   Base Package Price
 * + Additional Page Charges
 * + Catalogue Expansion
 * + Design Upgrade
 * + Additional Features (never double-charging included features)
 * + Architecture Upgrade
 * + Content Services
 * + Hosting Setup
 * - Discount
 */
export function computeOrderEstimate({
  answers = {},
  formSteps = [],
  services = [],
  currency = 'INR',
  rate = 85,
  appliedCoupon = null,
}) {
  const safeSteps = Array.isArray(formSteps) ? formSteps : [];
  const safeServices = Array.isArray(services) ? services : [];
  const projectSlug = String(answers.project_type || '').trim();
  const pkgDefaults = PACKAGE_DEFAULTS[projectSlug] || null;
  const projectStep = safeSteps.find((s) => s.step_key === 'project_type');
  const projectOpt = (Array.isArray(projectStep?.options) ? projectStep.options : []).find(
    (o) => o.value === projectSlug || o.label === projectSlug
  );
  const matchedSrv = safeServices.find((s) => s.slug === projectSlug);
  const includedFeatureSet = new Set(pkgDefaults?.includedFeatures || []);
  const disabledFeatureSet = new Set(pkgDefaults?.disabledFeatureKeys || pkgDefaults?.includedFeatures || []);

  // Helper to resolve independent INR & USD pair for a step option
  const readPair = (opt, mode = 'price') => {
    const inr = getOptionAmount(opt, 'INR', rate, mode);
    const usd = getOptionAmount(opt, 'USD', rate, mode);
    return { inr, usd, active: currency === 'INR' ? inr : usd };
  };

  // 1. Base Package
  let serviceTitle = 'Not selected yet';
  let baseInr = 0;
  let baseUsd = 0;
  let isCustomQuote = Boolean(pkgDefaults?.customQuote);
  let manualQuoteItems = [];

  if (projectSlug === '__custom__') {
    serviceTitle = String(answers.project_type_custom || 'Custom Website / Application').trim() || 'Custom Website / Application';
    isCustomQuote = true;
    manualQuoteItems.push(`Custom Project: ${serviceTitle}`);
  } else if (matchedSrv) {
    // Master source: Admin Services table independent INR & USD values
    serviceTitle = matchedSrv.title || projectOpt?.label || projectSlug;
    baseInr = getServiceDisplayPrice(matchedSrv, 'INR', rate);
    baseUsd = getServiceDisplayPrice(matchedSrv, 'USD', rate);
  } else if (projectOpt) {
    serviceTitle = projectOpt.label || projectSlug;
    baseInr = getOptionAmount(projectOpt, 'INR', rate, 'price');
    baseUsd = getOptionAmount(projectOpt, 'USD', rate, 'price');
  } else if (projectSlug) {
    serviceTitle = projectSlug.replace(/-/g, ' ');
    baseInr = DEFAULT_SERVICE_INR_MAP[projectSlug] || 0;
    baseUsd = DEFAULT_SERVICE_USD_MAP[projectSlug] || 0;
  }

  const findOpt = (stepKey, val) => {
    const st = safeSteps.find((s) => s.step_key === stepKey);
    const opts = Array.isArray(st?.options) ? st.options : [];
    return opts.find((o) => o.value === val || o.label === val) || null;
  };

  // 2. Additional Page Charges (pages_scope)
  let pagesLabel = pkgDefaults?.defaultPagesLabel || '—';
  let pagesInr = 0;
  let pagesUsd = 0;
  if (answers.pages_scope === '__custom__') {
    pagesLabel = String(answers.pages_scope_custom || 'Custom pages').trim();
    manualQuoteItems.push(`Custom Pages: ${pagesLabel}`);
  } else if (answers.pages_scope) {
    const opt = findOpt('pages_scope', answers.pages_scope);
    if (opt) {
      pagesLabel = opt.label;
      const p = readPair(opt, 'price');
      pagesInr = p.inr;
      pagesUsd = p.usd;
      if (opt.custom_quote) {
        isCustomQuote = true;
        manualQuoteItems.push(`Page Scope: ${opt.label}`);
      }
    }
  }

  // 3. Catalogue Expansion (catalogue_scope / ecommerce_catalog)
  let catalogueLabel = pkgDefaults?.includedCatalogue || '';
  let catalogueInr = 0;
  let catalogueUsd = 0;
  const catVal = answers.catalogue_scope || answers.ecommerce_catalog;
  const catKey = answers.catalogue_scope ? 'catalogue_scope' : 'ecommerce_catalog';
  if (catVal === '__custom__') {
    catalogueLabel = String(answers[`${catKey}_custom`] || 'Custom catalogue').trim();
    manualQuoteItems.push(`Custom Catalogue: ${catalogueLabel}`);
  } else if (catVal) {
    const opt = findOpt(catKey, catVal);
    if (opt) {
      catalogueLabel = opt.label;
      const p = readPair(opt, 'price');
      catalogueInr = p.inr;
      catalogueUsd = p.usd;
      if (opt.custom_quote) {
        isCustomQuote = true;
        manualQuoteItems.push(`Catalogue: ${opt.label}`);
      }
    }
  }

  // 4. Design Upgrade (design_status)
  let designLabel = 'Standard Package Design';
  let designInr = 0;
  let designUsd = 0;
  if (answers.design_status === '__custom__') {
    designLabel = String(answers.design_status_custom || 'Custom design').trim();
    manualQuoteItems.push(`Custom Design: ${designLabel}`);
  } else if (answers.design_status) {
    const opt = findOpt('design_status', answers.design_status);
    if (opt) {
      designLabel = opt.label;
      const p = readPair(opt, 'price');
      designInr = p.inr;
      designUsd = p.usd;
    }
  }

  // 5. Additional Features (core_features) — NEVER double charge included features
  const featureStep = safeSteps.find((s) => s.step_key === 'core_features');
  const featureOpts = Array.isArray(featureStep?.options) ? featureStep.options : [];
  const selectedFeaturesRaw = Array.isArray(answers.core_features) ? answers.core_features : [];
  const includedFeaturesList = Array.from(includedFeatureSet);
  const paidFeatures = [];
  let featuresInr = 0;
  let featuresUsd = 0;

  selectedFeaturesRaw.forEach((fVal) => {
    if (includedFeatureSet.has(fVal) || disabledFeatureSet.has(fVal)) return; // Skip double-charging
    const opt = featureOpts.find((o) => o.value === fVal || o.label === fVal);
    if (!opt && featureOpts.length > 0) return; // Ignore stale draft keys no longer in current form options
    const inr = opt ? getOptionAmount(opt, 'INR', rate, 'cost') : 0;
    const usd = opt ? getOptionAmount(opt, 'USD', rate, 'cost') : 0;
    paidFeatures.push({
      label: opt?.label || fVal,
      value: fVal,
      inr,
      usd,
      price: currency === 'INR' ? inr : usd,
    });
    featuresInr += inr;
    featuresUsd += usd;
  });

  const customFeatureText = String(answers.core_features_custom || '').trim();
  if (customFeatureText) {
    isCustomQuote = true;
    manualQuoteItems.push(`Custom Feature: ${customFeatureText} (Requires Manual Quotation)`);
  }

  // 6. Architecture Upgrade (advanced_architecture / saas_architecture)
  let archLabel = '';
  let archInr = 0;
  let archUsd = 0;
  const archVal = answers.advanced_architecture || answers.saas_architecture;
  const archKey = answers.advanced_architecture ? 'advanced_architecture' : 'saas_architecture';
  if (archVal === '__custom__') {
    archLabel = String(answers[`${archKey}_custom`] || 'Custom architecture').trim();
    manualQuoteItems.push(`Custom Architecture: ${archLabel}`);
  } else if (archVal) {
    const opt = findOpt(archKey, archVal);
    if (opt) {
      archLabel = opt.label;
      const p = readPair(opt, 'price');
      archInr = p.inr;
      archUsd = p.usd;
    }
  }

  // 7. Content Services (content_status)
  let contentLabel = '';
  let contentInr = 0;
  let contentUsd = 0;
  if (answers.content_status === '__custom__') {
    contentLabel = String(answers.content_status_custom || 'Custom content').trim();
  } else if (answers.content_status) {
    const opt = findOpt('content_status', answers.content_status);
    if (opt) {
      contentLabel = opt.label;
      const p = readPair(opt, 'price');
      contentInr = p.inr;
      contentUsd = p.usd;
    }
  }

  // 8. Hosting Setup (domain_hosting)
  let hostingLabel = '';
  let hostingInr = 0;
  let hostingUsd = 0;
  if (answers.domain_hosting === '__custom__') {
    hostingLabel = String(answers.domain_hosting_custom || 'Custom hosting').trim();
  } else if (answers.domain_hosting) {
    const opt = findOpt('domain_hosting', answers.domain_hosting);
    if (opt) {
      hostingLabel = opt.label;
      const p = readPair(opt, 'price');
      hostingInr = p.inr;
      hostingUsd = p.usd;
    }
  }

  // Subtotal in independent INR and USD
  const subtotalInr = baseInr + pagesInr + catalogueInr + designInr + featuresInr + archInr + contentInr + hostingInr;
  const subtotalUsd = baseUsd + pagesUsd + catalogueUsd + designUsd + featuresUsd + archUsd + contentUsd + hostingUsd;
  const subtotal = currency === 'INR' ? subtotalInr : subtotalUsd;

  // Coupon Discount (never double-converting percent; fixed coupons read amount in active currency)
  const calcDiscount = (baseAmt, curr) => {
    if (!appliedCoupon || baseAmt <= 0) return 0;
    const dVal = Number(appliedCoupon.discount_value) || 0;
    if (appliedCoupon.discount_type === 'percent') {
      let raw = Math.round((baseAmt * dVal) / 100);
      if (appliedCoupon.max_discount !== null && appliedCoupon.max_discount !== undefined) {
        const cap = Number(appliedCoupon.max_discount) || 0;
        raw = Math.min(raw, curr === 'INR' ? Math.round(cap * rate) : cap);
      }
      return Math.min(baseAmt, raw);
    }
    const fixed = curr === 'INR' ? Math.round(dVal * rate) : dVal;
    return Math.min(baseAmt, fixed);
  };

  const discountInr = calcDiscount(subtotalInr, 'INR');
  const discountUsd = calcDiscount(subtotalUsd, 'USD');
  const discountAmount = currency === 'INR' ? discountInr : discountUsd;

  const finalInr = Math.max(0, subtotalInr - discountInr);
  const finalUsd = Math.max(0, subtotalUsd - discountUsd);
  const finalTotal = currency === 'INR' ? finalInr : finalUsd;

  // Unified itemized lines for UI (Desktop Sidebar, Mobile Sheet) & Quotation PDF
  const lineItems = [];
  if (baseInr > 0 || baseUsd > 0 || projectSlug) {
    lineItems.push({
      key: 'base_package',
      category: 'Base Package',
      name: serviceTitle,
      details: pkgDefaults?.includedDisplay?.length
        ? `Includes: ${pkgDefaults.includedDisplay.join(', ')}`
        : matchedSrv?.short_desc || '',
      inr: baseInr,
      usd: baseUsd,
      price: currency === 'INR' ? baseInr : baseUsd,
      status: isCustomQuote && baseInr === 0 && baseUsd === 0 ? 'Custom Quote' : 'Paid',
    });
  }
  if (pagesInr > 0 || pagesUsd > 0) {
    lineItems.push({
      key: 'extra_pages',
      category: 'Additional Pages',
      name: pagesLabel,
      details: 'Beyond included package pages',
      inr: pagesInr,
      usd: pagesUsd,
      price: currency === 'INR' ? pagesInr : pagesUsd,
      status: 'Paid',
    });
  }
  if (catalogueInr > 0 || catalogueUsd > 0) {
    lineItems.push({
      key: 'catalogue',
      category: 'Catalogue Expansion',
      name: catalogueLabel,
      details: 'Beyond included package catalogue limit',
      inr: catalogueInr,
      usd: catalogueUsd,
      price: currency === 'INR' ? catalogueInr : catalogueUsd,
      status: 'Paid',
    });
  }
  if (designInr > 0 || designUsd > 0) {
    lineItems.push({
      key: 'design_upgrade',
      category: 'Design Upgrade',
      name: designLabel,
      details: '',
      inr: designInr,
      usd: designUsd,
      price: currency === 'INR' ? designInr : designUsd,
      status: 'Paid',
    });
  }
  paidFeatures.forEach((pf) => {
    lineItems.push({
      key: `feature_${pf.value}`,
      category: 'Paid Add-on',
      name: pf.label,
      details: '',
      inr: pf.inr,
      usd: pf.usd,
      price: pf.price,
      status: 'Paid',
    });
  });
  if (archInr > 0 || archUsd > 0) {
    lineItems.push({
      key: 'architecture',
      category: 'Architecture Upgrade',
      name: archLabel,
      details: '',
      inr: archInr,
      usd: archUsd,
      price: currency === 'INR' ? archInr : archUsd,
      status: 'Paid',
    });
  }
  if (contentInr > 0 || contentUsd > 0) {
    lineItems.push({
      key: 'content',
      category: 'Content Services',
      name: contentLabel,
      details: '',
      inr: contentInr,
      usd: contentUsd,
      price: currency === 'INR' ? contentInr : contentUsd,
      status: 'Paid',
    });
  }
  if (hostingInr > 0 || hostingUsd > 0) {
    lineItems.push({
      key: 'hosting_setup',
      category: 'Hosting Setup',
      name: hostingLabel,
      details: 'One-time setup only. Domain & recurring hosting billed separately.',
      inr: hostingInr,
      usd: hostingUsd,
      price: currency === 'INR' ? hostingInr : hostingUsd,
      status: 'Paid',
    });
  }

  return {
    serviceSlug: projectSlug,
    serviceTitle,
    isCustomQuote,
    manualQuoteItems,
    includedPages: pkgDefaults?.defaultPages || '',
    includedPagesLabel: pkgDefaults?.defaultPagesLabel || '',
    includedDisplay: pkgDefaults?.includedDisplay || [],
    includedFeatureSet,
    disabledFeatureSet,
    includedFeaturesList,
    pagesLabel,
    catalogueLabel,
    designLabel,
    designVibe: answers.design_vibe || '—',
    archLabel,
    contentLabel,
    hostingLabel,
    timeline: answers.timeline || pkgDefaults?.defaultTimeline || matchedSrv?.timeline || 'Flexible',
    paidFeatures,
    customFeatureText,
    lineItems,
    baseInr,
    baseUsd,
    pagesInr,
    pagesUsd,
    catalogueInr,
    catalogueUsd,
    designInr,
    designUsd,
    featuresInr,
    featuresUsd,
    archInr,
    archUsd,
    contentInr,
    contentUsd,
    hostingInr,
    hostingUsd,
    subtotalInr,
    subtotalUsd,
    subtotal,
    discountInr,
    discountUsd,
    discountAmount,
    finalInr,
    finalUsd,
    finalTotal,
    // Backwards-compatible aliases
    estimatedBase: subtotal,
    numericBase: subtotal,
    features: [...includedFeaturesList, ...paidFeatures.map((f) => f.label)],
  };
}

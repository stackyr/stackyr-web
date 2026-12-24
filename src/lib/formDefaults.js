export const INPUT_TYPES = [
  { value: 'cards', label: 'Selectable Cards', desc: 'Visual grid cards with icons & dual INR/USD pricing' },
  { value: 'multi_chips', label: 'Multi-Select Chips', desc: 'Feature toggles with additive INR/USD cost' },
  { value: 'radio', label: 'Radio Choice List', desc: 'Single-choice list with optional INR/USD add-on' },
  { value: 'select', label: 'Dropdown Select', desc: 'Compact dropdown option list' },
  { value: 'budget_timeline', label: 'Budget Slider & Timeline', desc: 'Separate INR & USD ranges + timeline pills' },
  { value: 'file_upload', label: 'File Upload & URL', desc: 'Drag-and-drop files + reference URL' },
  { value: 'contact_group', label: 'Contact Details Block', desc: 'Customizable Name, Email, WhatsApp, Company, Notes + extra fields' },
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
    placeholder: 'Rohan Sharma',
    enabled: true,
    required: true,
    locked: false,
  },
  {
    key: 'contact_email',
    label: 'Verified Account Email',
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
    placeholder: 'e.g. Acme Studio Pvt. Ltd.',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'client_location',
    label: 'City & Country (for GST / Invoice)',
    type: 'text',
    placeholder: 'e.g. Kolkata, India or London, UK',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'project_notes',
    label: 'Key Requirements, Competitors & Special Notes',
    type: 'textarea',
    placeholder: 'List must-have pages, competitor links, payment/shipping needs, or launch deadlines...',
    enabled: true,
    required: false,
    locked: false,
  },
];

export const DEFAULT_BUDGET_OPTS = {
  show_budget: true,
  budget_label: 'Target Budget Range',
  // USD slider bounds (International boutique offshore market 2025–2026)
  minBudget: 350,
  maxBudget: 10000,
  stepBudget: 100,
  defaultBudget: 1500,
  // INR slider bounds (India domestic market 2025–2026 — separate PPP pricing)
  minBudgetInr: 12000,
  maxBudgetInr: 400000,
  stepBudgetInr: 5000,
  defaultBudgetInr: 55000,
  show_timeline: true,
  timeline_label: 'Preferred Launch Timeline',
  timeline_required: true,
  timelines: ['Urgent (7–10 Days)', '2–3 Weeks', '4–6 Weeks', '2–3 Months', 'Flexible'],
};

export const DEFAULT_UPLOAD_OPTS = {
  upload_enabled: true,
  upload_required: false,
  upload_label: 'Drop logos, brand kits, wireframes, or screenshots here',
  accepted: 'PDF, PNG, JPG, SVG, FIG, or DOCX',
  maxSizeMB: 10,
  url_enabled: true,
  url_required: false,
  url_label: 'Current website or inspiration link',
  placeholder: 'https://your-reference-site.com',
};

export const LIST_OPTION_TYPES = ['cards', 'multi_chips', 'select', 'radio'];

/**
 * Helper to resolve an option's numeric amount for the active currency ('INR' | 'USD').
 * Prefers explicit per-currency fields (price_inr/cost_inr vs price_usd/cost_usd),
 * falling back cleanly to legacy price/cost fields.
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
 * Dual-priced service base price resolver (uses explicit base_price_inr when available,
 * otherwise matches known web blueprint slugs or falls back to USD * rate).
 */
export const DEFAULT_SERVICE_INR_MAP = {
  'landing-page': 14999,
  'portfolio-website': 21999,
  'blog-cms-portal': 29999,
  'website-redesign': 34999,
  'business-website': 39999,
  'booking-portal': 64999,
  'e-commerce-store': 69999,
  'web-app-saas': 124999,
};

/**
 * 8 Complete Web-Only Packages with 2025–2026 market-calibrated India (INR) & International (USD) pricing.
 * Zero native mobile apps — strictly Websites, E-Commerce, Portals & Full-Stack Web Apps.
 */
export const PRO_WEB_SERVICES = [
  {
    slug: 'business-website',
    title: 'Business Website',
    category: 'websites',
    short_desc: 'Ideal for startups, agencies, and service brands needing fast conversion.',
    full_desc: 'Custom-engineered, high-converting brand and marketing website built with modern frontend architecture, responsive design, technical SEO, CMS editing, and smooth animations.',
    icon: 'Globe',
    base_price: 899,
    base_price_inr: 39999,
    timeline: '2–3 Weeks',
    features: ['Up to 6 custom pages', 'Responsive UI & CMS', 'Technical SEO & analytics', '30-day launch support'],
    is_featured: true,
    is_active: true,
    sort_order: 1,
  },
  {
    slug: 'landing-page',
    title: 'Landing Page / Funnel',
    category: 'websites',
    short_desc: 'High-converting single-page launch site for ads, campaigns, and waitlists.',
    full_desc: 'Conversion-engineered landing page designed for fast mobile loads, sharp copy hierarchy, lead capture forms, WhatsApp CTA, and GA4 / Meta Pixel tracking.',
    icon: 'Zap',
    base_price: 399,
    base_price_inr: 14999,
    timeline: '7–10 Days',
    features: ['Conversion-focused single page', 'Lead & WhatsApp capture', 'GA4 & Meta Pixel setup', 'Fast mobile performance'],
    is_featured: true,
    is_active: true,
    sort_order: 2,
  },
  {
    slug: 'e-commerce-store',
    title: 'E-Commerce Web Store',
    category: 'ecommerce',
    short_desc: 'Bespoke online storefront engineered for higher conversion and smooth checkout.',
    full_desc: 'Custom online web store with fast product discovery, frictionless checkout, Razorpay/Stripe integration, inventory sync, invoices, and automated order notifications.',
    icon: 'ShoppingBag',
    base_price: 1599,
    base_price_inr: 69999,
    timeline: '3–4 Weeks',
    features: ['Custom product & cart UI', 'Razorpay / Stripe checkout', 'Inventory & invoice automation', 'Order email & WhatsApp alerts'],
    is_featured: true,
    is_active: true,
    sort_order: 3,
  },
  {
    slug: 'web-app-saas',
    title: 'Web App / SaaS',
    category: 'webapps',
    short_desc: 'Full-stack SaaS MVP, client portal, or internal operations web platform.',
    full_desc: 'Production-ready web application or multi-tenant SaaS platform complete with authentication, role-based access control, subscription billing, interactive dashboards, and APIs.',
    icon: 'Boxes',
    base_price: 2999,
    base_price_inr: 124999,
    timeline: '4–8 Weeks',
    features: ['Auth, RBAC & workspaces', 'Subscription billing engine', 'Admin dashboard & APIs', 'CI/CD & cloud deployment'],
    is_featured: true,
    is_active: true,
    sort_order: 4,
  },
  {
    slug: 'booking-portal',
    title: 'Booking / Directory Portal',
    category: 'webapps',
    short_desc: 'Appointments, listings, availability calendars, and automated confirmations.',
    full_desc: 'Custom web portal for clinics, salons, tutors, consultants, and service marketplaces with real-time slot management, online deposits, and email/WhatsApp reminders.',
    icon: 'Calendar',
    base_price: 1499,
    base_price_inr: 64999,
    timeline: '3–5 Weeks',
    features: ['Slot & availability calendar', 'Online booking & payments', 'Admin listing management', 'Email & WhatsApp reminders'],
    is_featured: false,
    is_active: true,
    sort_order: 5,
  },
  {
    slug: 'portfolio-website',
    title: 'Portfolio / Personal Brand',
    category: 'websites',
    short_desc: 'Editorial showcase for creators, studios, coaches, and consultants.',
    full_desc: 'Fast, visually memorable personal brand or studio portfolio website featuring case studies, testimonials, lead capture, and polished micro-interactions.',
    icon: 'Sparkles',
    base_price: 499,
    base_price_inr: 21999,
    timeline: '1–2 Weeks',
    features: ['Custom editorial layout', 'Project case study pages', 'Contact & booking CTA', 'SEO & fast image delivery'],
    is_featured: false,
    is_active: true,
    sort_order: 6,
  },
  {
    slug: 'blog-cms-portal',
    title: 'Blog / News / CMS Portal',
    category: 'cms',
    short_desc: 'Content-first website with fast publishing, search, and technical SEO.',
    full_desc: 'High-speed editorial blog, magazine, or knowledge portal with easy CMS publishing, categories, author profiles, search, newsletter capture, and schema markup.',
    icon: 'FileText',
    base_price: 699,
    base_price_inr: 29999,
    timeline: '2–3 Weeks',
    features: ['Admin CMS editor', 'Categories, tags & search', 'Article SEO & schema', 'Newsletter integration'],
    is_featured: false,
    is_active: true,
    sort_order: 7,
  },
  {
    slug: 'website-redesign',
    title: 'Redesign & Speed Upgrade',
    category: 'redesign',
    short_desc: 'Modernize an existing website with fresh UI and Core Web Vitals.',
    full_desc: 'Complete visual overhaul and performance optimization of your existing website—preserving SEO rankings with 301 redirects while boosting mobile speed and conversions.',
    icon: 'Wand2',
    base_price: 799,
    base_price_inr: 34999,
    timeline: '2–3 Weeks',
    features: ['Modern UI/UX refresh', 'Core Web Vitals boost', 'SEO-safe 301 redirects', 'Responsive mobile polish'],
    is_featured: false,
    is_active: true,
    sort_order: 8,
  },
];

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
  return Number(service.base_price) || 0;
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
      { value: 'option_1', label: 'Option 1', desc: 'Describe this choice...', icon: 'Globe', price: 699, price_usd: 699, price_inr: 29999, fullWidth: false },
      { value: 'option_2', label: 'Option 2', desc: 'Describe this choice...', icon: 'Sparkles', price: 1199, price_usd: 1199, price_inr: 49999, fullWidth: false },
    ];
  }
  if (type === 'multi_chips') {
    return [
      { value: 'Feature A', label: 'Feature A', icon: 'Zap', cost: 140, cost_usd: 140, cost_inr: 6000 },
      { value: 'Feature B', label: 'Feature B', icon: 'ShieldCheck', cost: 280, cost_usd: 280, cost_inr: 12000 },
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
 * Complete, Web-Only Quotation-Ready Requirement Form (14 smart steps — zero native mobile apps).
 * Normal website clients see 12 steps (e-commerce & SaaS steps appear conditionally).
 * Uses 2025–2026 market-calibrated India domestic INR pricing & boutique international USD pricing (PPP).
 */
export const PRO_WEB_FORM_STEPS = [
  {
    step_key: 'project_type',
    step_order: 1,
    prompt: 'What type of website or web app are we building for you?',
    helper_text: 'Choose the closest web category to calibrate your live quotation estimate.',
    input_type: 'cards',
    options: [
      {
        value: 'business-website',
        label: 'Business / Corporate Website',
        desc: 'Modern brand website built to convert visitors into leads.',
        icon: 'Globe',
        price: 899,
        price_usd: 899,
        price_inr: 39999,
      },
      {
        value: 'landing-page',
        label: 'Landing Page / Funnel',
        desc: 'High-converting single page for ads, launches, or campaigns.',
        icon: 'Zap',
        price: 399,
        price_usd: 399,
        price_inr: 14999,
      },
      {
        value: 'e-commerce-store',
        label: 'E-Commerce Web Store',
        desc: 'Online storefront with catalog, cart, checkout & payment gateway.',
        icon: 'ShoppingBag',
        price: 1599,
        price_usd: 1599,
        price_inr: 69999,
      },
      {
        value: 'web-app-saas',
        label: 'Custom Web App / SaaS',
        desc: 'Full-stack web platform with auth, dashboards, billing & APIs.',
        icon: 'Boxes',
        price: 2999,
        price_usd: 2999,
        price_inr: 124999,
      },
      {
        value: 'booking-portal',
        label: 'Booking / Directory Portal',
        desc: 'Appointments, listings, availability calendars & confirmations.',
        icon: 'Calendar',
        price: 1499,
        price_usd: 1499,
        price_inr: 64999,
      },
      {
        value: 'portfolio-website',
        label: 'Portfolio / Personal Brand',
        desc: 'Editorial showcase for creators, studios, coaches & consultants.',
        icon: 'Sparkles',
        price: 499,
        price_usd: 499,
        price_inr: 21999,
      },
      {
        value: 'blog-cms-portal',
        label: 'Blog / News / CMS Portal',
        desc: 'Content-first website with fast publishing, search & SEO.',
        icon: 'FileText',
        price: 699,
        price_usd: 699,
        price_inr: 29999,
      },
      {
        value: 'website-redesign',
        label: 'Redesign & Speed Upgrade',
        desc: 'Modernize an existing website with fresh UI & Core Web Vitals.',
        icon: 'Wand2',
        price: 799,
        price_usd: 799,
        price_inr: 34999,
      },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'business_goal',
    step_order: 2,
    prompt: 'What is the #1 goal for this website?',
    helper_text: 'Helps us structure conversion flows and recommend the right stack.',
    input_type: 'radio',
    options: [
      { value: 'leads', label: 'Generate Leads & Inquiries', desc: 'Forms, WhatsApp CTA, call bookings & high-converting landing flow.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'sales', label: 'Sell Products or Digital Goods Online', desc: 'Checkout, Razorpay/Stripe, shipping, invoices & order tracking.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'saas_mvp', label: 'Launch a Web App / SaaS MVP', desc: 'User accounts, subscriptions, dashboards & scalable backend.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'bookings', label: 'Accept Bookings or Appointments', desc: 'Time slots, calendar sync, automated email/WhatsApp reminders.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'brand', label: 'Build Brand Authority & Portfolio', desc: 'Premium visual identity, speed, trust badges & case studies.', price: 0, price_usd: 0, price_inr: 0 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'pages_scope',
    step_order: 3,
    prompt: 'Roughly how many pages or web screens do you need?',
    helper_text: 'Includes Home, About, Services, Contact, Dashboard views, etc.',
    input_type: 'cards',
    options: [
      { value: '1-page', label: '1 Page (Single Scroll)', desc: 'Focused landing page or campaign funnel.', icon: 'FileText', price: 0, price_usd: 0, price_inr: 0 },
      { value: '3-5-pages', label: '3–5 Core Pages', desc: 'Ideal starter website scope.', icon: 'Layers', price: 0, price_usd: 0, price_inr: 0 },
      { value: '6-10-pages', label: '6–10 Pages', desc: 'Growing business site with extra landing pages.', icon: 'LayoutGrid', price: 260, price_usd: 260, price_inr: 12000 },
      { value: '11-20-pages', label: '11–20 Pages / Views', desc: 'Rich corporate site or multi-view web portal.', icon: 'Boxes', price: 540, price_usd: 540, price_inr: 25000 },
      { value: '20-plus-pages', label: '20+ Pages / Full Web App', desc: 'Large content portal or complex SaaS interface.', icon: 'Database', price: 980, price_usd: 980, price_inr: 45000, fullWidth: true },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'preferred_stack',
    step_order: 4,
    prompt: 'Do you have a preferred platform or tech stack?',
    helper_text: 'No worries if unsure — we recommend the fastest, most maintainable option for your quote.',
    input_type: 'radio',
    options: [
      { value: 'recommend', label: 'No Preference — Recommend Best for Me', desc: 'We pick the ideal stack based on your budget, speed & scale.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'custom_react', label: 'Custom Code (React / Next.js / Supabase)', desc: 'Ultra-fast, scalable, 100% ownership with zero plugin bloat.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'shopify', label: 'Shopify (For E-Commerce)', desc: 'Best for D2C brands needing quick inventory & shipping apps.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'wordpress_webflow', label: 'WordPress / Webflow CMS', desc: 'Great for content-heavy marketing teams & easy blog edits.', price: 0, price_usd: 0, price_inr: 0 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'ecommerce_catalog',
    step_order: 5,
    prompt: 'How large is your product catalog & store setup?',
    helper_text: 'Shown only for E-Commerce Web Stores — helps us quote product upload & migration accurately.',
    input_type: 'cards',
    options: [
      { value: 'up_to_50', label: 'Up to 50 Products', desc: 'Starter D2C store with clean categories & checkout.', icon: 'ShoppingBag', price: 0, price_usd: 0, price_inr: 0 },
      { value: '50_to_250', label: '50–250 Products + Filters', desc: 'Advanced variants, search filters & shipping automation.', icon: 'LayoutGrid', price: 320, price_usd: 320, price_inr: 14000 },
      { value: '250_plus', label: '250+ Products / CSV & ERP Sync', desc: 'Large catalog migration, bulk import & inventory sync.', icon: 'Database', price: 690, price_usd: 690, price_inr: 30000, fullWidth: true },
    ],
    depends_on_key: 'project_type',
    depends_on_value: 'e-commerce-store',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'design_status',
    step_order: 6,
    prompt: 'Do you already have UI designs or branding ready?',
    helper_text: 'Saves cost if you bring Figma files; or we craft everything from scratch.',
    input_type: 'cards',
    options: [
      { value: 'figma_ready', label: 'Figma / Designs Ready', desc: 'I already have finalized screens ready for development.', icon: 'CheckCircle2', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'custom_uiux', label: 'Need Custom UI/UX Design', desc: 'Bespoke responsive layouts crafted for your brand.', icon: 'Palette', price: 280, price_usd: 280, price_inr: 12000 },
      { value: 'brand_and_uiux', label: 'Need Brand Kit + UI/UX', desc: 'Logo, color/type system, plus complete website UI.', icon: 'Wand2', price: 540, price_usd: 540, price_inr: 24000, fullWidth: true },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'design_vibe',
    step_order: 7,
    prompt: 'Which visual style best matches your brand?',
    helper_text: 'Pick a direction so our design team nails the mood immediately.',
    input_type: 'cards',
    options: [
      { value: 'Minimal & Clean', label: 'Minimal & Clean', desc: 'Crisp typography, airy whitespace, and focused clarity.', icon: 'Sparkles', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Modern Editorial Dark', label: 'Modern Editorial Dark', desc: 'High-contrast dark surfaces with bold accent lighting.', icon: 'Moon', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Liquid Glass', label: 'Liquid Glass', desc: 'Frosted translucent cards, soft gradients & pill buttons.', icon: 'Layers', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Corporate Trust', label: 'Corporate Trust', desc: 'Structured grid engineered for enterprise credibility.', icon: 'Briefcase', price: 0, price_usd: 0, price_inr: 0 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
  {
    step_key: 'core_features',
    step_order: 8,
    prompt: 'Which web features & integrations do you need?',
    helper_text: 'Select all that apply — market-calibrated quotation estimate updates live.',
    input_type: 'multi_chips',
    options: [
      { value: 'Admin Dashboard', label: 'Admin Dashboard / CMS', icon: 'ShieldCheck', cost: 490, cost_usd: 490, cost_inr: 22000 },
      { value: 'Payment Gateway', label: 'Payment Gateway (Razorpay / Stripe)', icon: 'CreditCard', cost: 290, cost_usd: 290, cost_inr: 12000 },
      { value: 'User Auth & Roles', label: 'User Auth & Role Access', icon: 'KeyRound', cost: 320, cost_usd: 320, cost_inr: 14000 },
      { value: 'WhatsApp & Live Chat', label: 'WhatsApp & Live Chat', icon: 'MessageCircle', cost: 140, cost_usd: 140, cost_inr: 6000 },
      { value: 'Booking & Calendar', label: 'Booking & Calendar Engine', icon: 'Calendar', cost: 550, cost_usd: 550, cost_inr: 24000 },
      { value: 'AI Chatbot / Search', label: 'AI Chatbot / Smart Search', icon: 'Bot', cost: 650, cost_usd: 650, cost_inr: 28000 },
      { value: 'Blog / CMS Module', label: 'Blog / News Module', icon: 'FileText', cost: 190, cost_usd: 190, cost_inr: 9000 },
      { value: 'Multi-Language', label: 'Multi-Language Support (i18n)', icon: 'Globe', cost: 290, cost_usd: 290, cost_inr: 12000 },
      { value: 'Email / CRM Automation', label: 'Email / CRM Automation', icon: 'Mail', cost: 240, cost_usd: 240, cost_inr: 10000 },
      { value: 'Analytics & Pixel', label: 'Analytics, GA4 & Meta Pixel', icon: 'BarChart3', cost: 140, cost_usd: 140, cost_inr: 6000 },
      { value: 'Third-Party API Sync', label: 'API / Webhook Integration', icon: 'Code2', cost: 380, cost_usd: 380, cost_inr: 16000 },
      { value: 'SEO & Schema Pack', label: 'Technical SEO & Schema', icon: 'Search', cost: 290, cost_usd: 290, cost_inr: 12000 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'saas_architecture',
    step_order: 9,
    prompt: 'How should we architect your Web App / SaaS?',
    helper_text: 'Shown only for Custom Web App / SaaS builds.',
    input_type: 'cards',
    options: [
      { value: 'Single-Tenant MVP', label: 'Single-Tenant MVP', desc: 'Individual user accounts, dashboard & fast launch.', icon: 'User', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'Multi-Tenant Teams', label: 'Multi-Tenant Workspaces', desc: 'Organizations, team invites, RBAC & subscription billing.', icon: 'Building2', price: 790, price_usd: 790, price_inr: 35000 },
    ],
    depends_on_key: 'project_type',
    depends_on_value: 'web-app-saas',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'content_status',
    step_order: 10,
    prompt: 'Is your website text, photos & product data ready?',
    helper_text: 'Helps us plan timelines and SEO copywriting effort accurately.',
    input_type: 'radio',
    options: [
      { value: 'content_ready', label: 'Yes — Text & Images Are Ready', desc: 'I will share final copy, logos, and media.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'content_polish', label: 'Partial — Need Light Editing & Stock Assets', desc: 'I have rough notes; please polish & source imagery.', price: 140, price_usd: 140, price_inr: 6000 },
      { value: 'full_copywriting', label: 'Need Full SEO Copywriting & Visual Assets', desc: 'Conversion-ready copywriting & curated visuals for every page.', price: 320, price_usd: 320, price_inr: 14000 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'domain_hosting',
    step_order: 11,
    prompt: 'How are you handling domain, hosting & maintenance?',
    helper_text: 'Typical annual maintenance (AMC) is ~12–18% of initial build cost.',
    input_type: 'radio',
    options: [
      { value: 'client_owned', label: 'I Already Have Domain & Hosting', desc: 'We will deploy straight to your account with zero markup.', price: 0, price_usd: 0, price_inr: 0 },
      { value: 'setup_needed', label: 'Need Domain, SSL & Cloud Setup', desc: 'We configure DNS, SSL, email records & production hosting.', price: 110, price_usd: 110, price_inr: 4500 },
      { value: 'managed_amc', label: 'Setup + 1-Year Managed Maintenance (AMC)', desc: 'Hosting care, security patches, backups & priority updates.', price: 540, price_usd: 540, price_inr: 24000 },
    ],
    depends_on_key: '',
    depends_on_value: '',
    is_required: false,
    is_active: true,
  },
  {
    step_key: 'budget_timeline',
    step_order: 12,
    prompt: 'What is your target budget & launch timeline?',
    helper_text: 'Slide to match your investment range — urgent launches (<14 days) may carry a rush fee.',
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
    prompt: 'Share any logos, briefs, or reference websites',
    helper_text: 'Optional — upload PDFs, brand kits, screenshots, or drop an inspiration link.',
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
    prompt: 'Where should we send your formal quotation & Order ID?',
    helper_text: 'Your details appear cleanly on your official PDF quotation and GST/International invoice.',
    input_type: 'contact_group',
    options: { fields: DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f })) },
    depends_on_key: '',
    depends_on_value: '',
    is_required: true,
    is_active: true,
  },
];

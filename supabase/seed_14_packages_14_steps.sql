-- ============================================================================
-- STACKYR WEB: 14 Service Packages + 14 Dynamic Requirement Form Steps
-- SAFE IDEMPOTENT UPSERT (NO DELETES — preserves legacy packages & orders)
-- Run in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================
BEGIN;

-- Ensure independent INR column & all 15 input types exist
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS base_price_inr NUMERIC DEFAULT 0;
ALTER TABLE public.form_steps DROP CONSTRAINT IF EXISTS form_steps_input_type_check;
ALTER TABLE public.form_steps ADD CONSTRAINT form_steps_input_type_check CHECK (input_type IN (
  'cards', 'multi_chips', 'radio', 'select',
  'budget_timeline', 'file_upload', 'contact_group',
  'text', 'textarea', 'email', 'phone', 'number', 'url', 'date', 'checkbox'
));

-- Upsert all 14 Web-Only Service Packages (independent INR & USD pricing)
INSERT INTO public.services (
  slug, title, category, short_desc, full_desc, icon,
  base_price, base_price_inr, timeline, features,
  is_featured, is_active, sort_order
) VALUES
(
  'starter-landing', 'Starter Landing Page', 'websites',
  'A simple, professional landing page for individuals and small businesses looking to establish an online presence.', 'Get your business online with a clean and mobile-friendly single-page website designed to introduce your services and generate enquiries.

Included Pages: 1
Target Audience: Small businesses, new startups, freelancers, individual service providers, new local businesses.
Excluded: Admin dashboard, advanced CMS, online payments, e-commerce functionality, custom booking engine.
Note: One-time development charge. Domain registration, hosting subscriptions, renewals, paid plugins, third-party APIs, and applicable taxes are excluded.', 'Zap',
  99, 4999, '3–5 Days',
  '["Customizable single landing page","Hero, business intro & services","WhatsApp & direct call buttons","Google Maps link & contact section","Mobile responsive design","Basic on-page SEO"]'::jsonb, TRUE, TRUE, 1
),
(
  'local-shop', 'Local Shop Website', 'websites',
  'An affordable website for local retail stores and small shops.', 'Affordable retail showcase website featuring up to 20 products, product categories, opening hours, Google Maps, and instant WhatsApp product enquiries.

Included Pages: 3 | Included Catalogue: Up to 20 products
Target Audience: Grocery shops, clothing stores, electronics shops, mobile shops, bakeries, gift shops, small retailers.
Excluded: Shopping cart, online payment, automatic inventory management, customer accounts.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'ShoppingBag',
  149, 7999, '5–7 Days',
  '["Homepage, About & Product Showcase","Up to 20 products with images","Product categories","WhatsApp enquiries & direct calling","Google Maps & opening hours","Basic local SEO & responsive UI"]'::jsonb, TRUE, TRUE, 2
),
(
  'restaurant-cafe', 'Restaurant & Cafe Website', 'websites',
  'A beautiful online presence for restaurants, cafes, bakeries, and cloud kitchens.', 'Appetizing digital presence with a categorized food menu (up to 30 items), pricing, photo gallery, WhatsApp order enquiry, table booking enquiry, and Google Maps.

Included Pages: 4 | Included Menu: Up to 30 items
Target Audience: Small restaurants, cafes, food stalls, bakeries, cloud kitchens.
Excluded: Automated restaurant POS, delivery partner integration, advanced online ordering system, payment settlement system.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'Coffee',
  199, 9999, '5–7 Days',
  '["Restaurant homepage & photo gallery","Digital menu (up to 30 items)","Food categories & item pricing","WhatsApp order & table enquiry","Opening hours & Google Maps","Responsive design & basic SEO"]'::jsonb, TRUE, TRUE, 3
),
(
  'clinic-doctor', 'Clinic & Doctor Website', 'websites',
  'A professional online presence for doctors, clinics, dentists, and healthcare service providers.', 'Trust-building healthcare website showcasing doctor profiles, qualifications, treatments, consultation timings, appointment enquiry form, WhatsApp contact, and patient testimonials.

Included Pages: 5
Target Audience: Private doctors, small clinics, dental clinics, physiotherapists, diagnostic centres.
Excluded: Hospital management system, electronic medical records, patient portal, online prescription system, advanced appointment automation.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'Stethoscope',
  249, 11999, '7–10 Days',
  '["Clinic homepage & doctor profile","Qualifications & treatments list","Consultation timings & Google Maps","Appointment enquiry & WhatsApp","Patient testimonials","Responsive UI & basic local SEO"]'::jsonb, FALSE, TRUE, 4
),
(
  'portfolio', 'Portfolio Website', 'websites',
  'Showcase your work, skills, resume, and personal brand online.', 'Editorial personal brand and portfolio website with project galleries, resume download, testimonials, contact form, and social media links.

Included Pages: 4
Target Audience: Freelancers, designers, developers, photographers, artists, personal brands.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'Sparkles',
  179, 8999, '5–7 Days',
  '["Personal intro, About & Skills","Project portfolio & photo gallery","Resume download & testimonials","Contact form & social media links","Responsive design & basic SEO"]'::jsonb, FALSE, TRUE, 5
),
(
  'business-website', 'Business Website', 'websites',
  'Complete 5-page website for growing businesses, agencies, and consultants.', 'Professional multi-page website built with custom branding, enquiry form, WhatsApp integration, Google Maps, analytics setup, and on-page SEO.

Included Pages: 5
Target Audience: Growing businesses, professional service providers, agencies, consultants, local companies.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'Globe',
  349, 14999, '10–14 Days',
  '["Homepage, About, Services & Contact","Custom branding & responsive design","Enquiry form & WhatsApp integration","Google Maps & analytics setup","Basic on-page SEO"]'::jsonb, TRUE, TRUE, 6
),
(
  'corporate-website', 'Corporate Website', 'websites',
  'Premium 10-page custom website for established companies and organisations.', 'Full-featured corporate platform with custom UI, team & department profiles, case studies, CMS-powered news/blog, enquiry management, analytics, advanced SEO, and schema markup.

Included Pages: 10
Target Audience: Established companies, corporate organisations, manufacturing businesses, professional agencies.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'Building2',
  599, 24999, '2–3 Weeks',
  '["Premium custom UI (up to 10 pages)","Company, team & department profiles","Case studies & CMS news/blog","Enquiry management & analytics","Advanced SEO & schema config"]'::jsonb, FALSE, TRUE, 7
),
(
  'education-website', 'Education & Coaching Website', 'websites',
  'Dedicated website for coaching centres, training institutes, and tutors.', 'Structured institute website featuring course catalogues, faculty profiles, batch timings, admission enquiries, results showcase, notice board, PDF downloads, and gallery.

Included Pages: 7
Target Audience: Coaching centres, training institutes, educational organisations, private tutors, skill development centres.
Excluded: Full LMS, online examination system, automated student management, video course subscription platform.
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'GraduationCap',
  399, 17999, '2 Weeks',
  '["Institute homepage & course catalogue","Faculty profiles & batch info","Admission enquiry & notice board","Results section & PDF downloads","Gallery & WhatsApp integration"]'::jsonb, FALSE, TRUE, 8
),
(
  'ecommerce-starter', 'E-Commerce Starter', 'ecommerce',
  'Launch your online store with up to 50 products, cart, checkout, and payment gateway.', 'Ready-to-sell e-commerce store featuring product catalogue (up to 50 products), shopping cart, secure checkout, payment gateway integration, basic admin dashboard, order management, and email order notifications.

Included Pages: 5 | Included Products: Up to 50
Note: One-time development charge. Domain, hosting, payment gateway transaction fees, and applicable taxes are separate.', 'ShoppingBag',
  599, 24999, '2–3 Weeks',
  '["Product catalogue (up to 50 products)","Shopping cart & payment gateway","Basic admin & order management","Email order notifications","Responsive UI & basic SEO"]'::jsonb, FALSE, TRUE, 9
),
(
  'ecommerce-pro', 'E-Commerce Professional', 'ecommerce',
  'Advanced online store with up to 250 products, inventory, coupons, tracking & invoices.', 'Complete growth e-commerce platform including everything in Starter plus advanced product filters, inventory management, customer accounts, coupon & discount management, order tracking, invoice generation, advanced admin dashboard, and advanced SEO.

Included Pages: 10 | Included Products: Up to 250
Note: One-time development charge. Domain, hosting, gateway fees, and applicable taxes are separate.', 'Store',
  999, 44999, '3–5 Weeks',
  '["Everything in Starter (up to 250 products)","Advanced filters & inventory management","Customer accounts & coupon system","Order tracking & invoice generation","Advanced admin & SEO setup"]'::jsonb, FALSE, TRUE, 10
),
(
  'booking-portal', 'Booking & Appointment Portal', 'webapps',
  'Online booking portal with availability calendar, admin controls & WhatsApp reminders.', 'Full booking web portal with interactive availability calendar, appointment enquiries, booking status management, admin controls, email notifications, and WhatsApp reminders.

Included Pages: 5
Note: One-time development charge. Domain, hosting, WhatsApp API fees, and applicable taxes are separate.', 'Calendar',
  499, 19999, '2–3 Weeks',
  '["Booking interface & calendar","Admin controls & status management","Email notifications","WhatsApp reminders","Responsive design"]'::jsonb, FALSE, TRUE, 11
),
(
  'blog-cms', 'Blog & CMS Website', 'cms',
  'Content-first website with CMS editor, publishing, categories, search & newsletter.', 'Fast publishing website featuring content management system, rich admin editor, categories and tags, search, image management, SEO metadata, and newsletter integration.

Included Pages: 5
Note: One-time development charge. Domain, hosting, renewals, and applicable taxes are separate.', 'FileText',
  449, 19999, '2–3 Weeks',
  '["CMS & rich admin editor","Blog publishing, categories & tags","Search & image management","SEO metadata & newsletter","Responsive design"]'::jsonb, FALSE, TRUE, 12
),
(
  'website-redesign', 'Website Redesign', 'redesign',
  'Modernize your existing website with fresh UI, speed optimization & SEO preservation.', 'Comprehensive UI refresh of your existing website including site audit, responsive layout, speed optimization, SEO preservation, and improved navigation.

Included Pages: Existing scope
Note: Existing website migration, extensive backend redevelopment, and complex integrations require custom quotation. Domain, hosting, and taxes are separate.', 'Wand2',
  249, 9999, '7–14 Days',
  '["Existing website audit & UI redesign","Responsive layout & better UX","Speed optimization","SEO preservation & navigation"]'::jsonb, FALSE, TRUE, 13
),
(
  'web-app-saas', 'Custom Web App / SaaS', 'webapps',
  'Starting from ₹49,999 / $1,499 — custom dashboards, auth, APIs & SaaS platforms.', 'Tailored full-stack web application or SaaS platform scoped through custom quotation. Potential modules include authentication, user roles, admin dashboard, database integration, API development, custom workflows, SaaS architecture, deployment, and security implementation.

Pricing: Starting from ₹49,999 / $1,499 (final quote determined by approved project scope).
Note: Domain, cloud hosting, third-party APIs, and applicable taxes are separate.', 'Boxes',
  1499, 49999, '4–8 Weeks',
  '["Auth, user roles & admin dashboard","Database & API development","Custom workflows & SaaS architecture","Cloud deployment & security"]'::jsonb, FALSE, TRUE, 14
)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  short_desc = EXCLUDED.short_desc,
  full_desc = EXCLUDED.full_desc,
  icon = EXCLUDED.icon,
  base_price = EXCLUDED.base_price,
  base_price_inr = EXCLUDED.base_price_inr,
  timeline = EXCLUDED.timeline,
  features = EXCLUDED.features,
  is_featured = EXCLUDED.is_featured,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order;

-- Upsert all 14 Requirement Form Steps (independent INR & USD pricing)
INSERT INTO public.form_steps (
  step_key, step_order, prompt, helper_text, input_type,
  options, depends_on_key, depends_on_value, is_required, is_active
) VALUES
(
  'project_type', 1, 'What type of website or web application are you looking to build?', 'Choose a package to prefill included pages, delivery timeline & live pricing.',
  'cards', '[{"value":"starter-landing","label":"Starter Landing Page","desc":"A simple, professional landing page for individuals and small businesses looking to establish an online presence.","icon":"Zap","category":"websites","timeline":"3–5 Days","included_pages":"1","is_custom_quote":false,"price":99,"price_usd":99,"price_inr":4999},{"value":"local-shop","label":"Local Shop Website","desc":"An affordable website for local retail stores and small shops.","icon":"ShoppingBag","category":"websites","timeline":"5–7 Days","included_pages":"3","is_custom_quote":false,"price":149,"price_usd":149,"price_inr":7999},{"value":"restaurant-cafe","label":"Restaurant & Cafe Website","desc":"A beautiful online presence for restaurants, cafes, bakeries, and cloud kitchens.","icon":"Coffee","category":"websites","timeline":"5–7 Days","included_pages":"4","is_custom_quote":false,"price":199,"price_usd":199,"price_inr":9999},{"value":"clinic-doctor","label":"Clinic & Doctor Website","desc":"A professional online presence for doctors, clinics, dentists, and healthcare service providers.","icon":"Stethoscope","category":"websites","timeline":"7–10 Days","included_pages":"5","is_custom_quote":false,"price":249,"price_usd":249,"price_inr":11999},{"value":"portfolio","label":"Portfolio Website","desc":"Showcase your work, skills, resume, and personal brand online.","icon":"Sparkles","category":"websites","timeline":"5–7 Days","included_pages":"4","is_custom_quote":false,"price":179,"price_usd":179,"price_inr":8999},{"value":"business-website","label":"Business Website","desc":"Complete 5-page website for growing businesses, agencies, and consultants.","icon":"Globe","category":"websites","timeline":"10–14 Days","included_pages":"5","is_custom_quote":false,"price":349,"price_usd":349,"price_inr":14999},{"value":"corporate-website","label":"Corporate Website","desc":"Premium 10-page custom website for established companies and organisations.","icon":"Building2","category":"websites","timeline":"2–3 Weeks","included_pages":"10","is_custom_quote":false,"price":599,"price_usd":599,"price_inr":24999},{"value":"education-website","label":"Education & Coaching Website","desc":"Dedicated website for coaching centres, training institutes, and tutors.","icon":"GraduationCap","category":"websites","timeline":"2 Weeks","included_pages":"7","is_custom_quote":false,"price":399,"price_usd":399,"price_inr":17999},{"value":"ecommerce-starter","label":"E-Commerce Starter","desc":"Launch your online store with up to 50 products, cart, checkout, and payment gateway.","icon":"ShoppingBag","category":"ecommerce","timeline":"2–3 Weeks","included_pages":"5","is_custom_quote":false,"price":599,"price_usd":599,"price_inr":24999},{"value":"ecommerce-pro","label":"E-Commerce Professional","desc":"Advanced online store with up to 250 products, inventory, coupons, tracking & invoices.","icon":"Store","category":"ecommerce","timeline":"3–5 Weeks","included_pages":"10","is_custom_quote":false,"price":999,"price_usd":999,"price_inr":44999},{"value":"booking-portal","label":"Booking & Appointment Portal","desc":"Online booking portal with availability calendar, admin controls & WhatsApp reminders.","icon":"Calendar","category":"webapps","timeline":"2–3 Weeks","included_pages":"5","is_custom_quote":false,"price":499,"price_usd":499,"price_inr":19999},{"value":"blog-cms","label":"Blog & CMS Website","desc":"Content-first website with CMS editor, publishing, categories, search & newsletter.","icon":"FileText","category":"cms","timeline":"2–3 Weeks","included_pages":"5","is_custom_quote":false,"price":449,"price_usd":449,"price_inr":19999},{"value":"website-redesign","label":"Website Redesign","desc":"Modernize your existing website with fresh UI, speed optimization & SEO preservation.","icon":"Wand2","category":"redesign","timeline":"7–14 Days","included_pages":"Existing scope","is_custom_quote":false,"price":249,"price_usd":249,"price_inr":9999},{"value":"web-app-saas","label":"Custom Web App / SaaS","desc":"Starting from ₹49,999 / $1,499 — custom dashboards, auth, APIs & SaaS platforms.","icon":"Boxes","category":"webapps","timeline":"4–8 Weeks","included_pages":"Custom","is_custom_quote":true,"price":1499,"price_usd":1499,"price_inr":49999}]'::jsonb, '', '',
  TRUE, TRUE
),
(
  'business_goal', 2, 'What is the primary goal of your website?', 'Helps us tailor conversion flows and calls to action.',
  'radio', '[{"value":"Generate More Leads","label":"Generate More Leads","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Increase Sales","label":"Increase Sales","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Build Brand Identity","label":"Build Brand Identity","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Online Booking","label":"Online Booking","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Showcase Products / Services","label":"Showcase Products / Services","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Build a Web Application","label":"Build a Web Application","desc":"","price":0,"price_usd":0,"price_inr":0}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'pages_scope', 3, 'Do you need any additional pages beyond your package?', 'Pages already included in your selected package are free (₹0 / $0).',
  'cards', '[{"value":"included","label":"Included Package Pages","desc":"Use the exact page count included in your chosen package.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"extra-1-3","label":"1–3 Extra Pages","desc":"Add up to 3 extra custom pages.","icon":"FileText","price":49,"price_usd":49,"price_inr":1500},{"value":"extra-4-5","label":"4–5 Extra Pages","desc":"Add 4 to 5 extra sections or pages.","icon":"Layers","price":89,"price_usd":89,"price_inr":3000},{"value":"extra-6-10","label":"6–10 Extra Pages","desc":"Ideal for larger service or corporate sites.","icon":"LayoutGrid","price":149,"price_usd":149,"price_inr":6000},{"value":"extra-11-20","label":"11–20 Extra Pages","desc":"Multi-department or large content sites.","icon":"Boxes","price":299,"price_usd":299,"price_inr":12000},{"value":"extra-20-plus","label":"20+ Extra Pages","desc":"Requires custom quotation based on sitemap.","icon":"Database","price":0,"price_usd":0,"price_inr":0,"custom_quote":true,"fullWidth":true}]'::jsonb, '', '',
  TRUE, TRUE
),
(
  'preferred_stack', 4, 'Do you have a preferred platform or technology?', 'All choices below are included at ₹0 / $0 — choose freely.',
  'radio', '[{"value":"Recommend Best Technology","label":"Recommend Best Technology","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"React / Next.js","label":"React / Next.js","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"WordPress","label":"WordPress","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Shopify","label":"Shopify","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Webflow","label":"Webflow","desc":"","price":0,"price_usd":0,"price_inr":0},{"value":"Custom Technology Stack","label":"Custom Technology Stack","desc":"","price":0,"price_usd":0,"price_inr":0}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'catalogue_scope', 5, 'How many products or menu items do you need uploaded?', 'Items already included in your package are never charged twice.',
  'cards', '[{"value":"local-up-to-20","show_for":"local-shop","label":"Up to 20 products (Included)","desc":"Included in Local Shop Website.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"local-21-50","show_for":"local-shop","label":"21–50 products","desc":"Extra product entries & images.","icon":"ShoppingBag","price":49,"price_usd":49,"price_inr":1500},{"value":"local-51-100","show_for":"local-shop","label":"51–100 products","desc":"Extended local catalogue setup.","icon":"LayoutGrid","price":89,"price_usd":89,"price_inr":3000},{"value":"local-100-plus","show_for":"local-shop","label":"100+ products","desc":"Requires custom quotation.","icon":"Database","price":0,"price_usd":0,"price_inr":0,"custom_quote":true},{"value":"rest-up-to-30","show_for":"restaurant-cafe","label":"Up to 30 menu items (Included)","desc":"Included in Restaurant & Cafe Website.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"rest-31-60","show_for":"restaurant-cafe","label":"31–60 menu items","desc":"Extra dishes, photos & pricing.","icon":"Coffee","price":49,"price_usd":49,"price_inr":1500},{"value":"rest-60-plus","show_for":"restaurant-cafe","label":"60+ menu items","desc":"Requires custom quotation.","icon":"Database","price":0,"price_usd":0,"price_inr":0,"custom_quote":true,"fullWidth":true},{"value":"ecom-s-up-to-50","show_for":"ecommerce-starter","label":"Up to 50 products (Included)","desc":"Included in E-Commerce Starter.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"ecom-s-51-250","show_for":"ecommerce-starter","label":"51–250 products","desc":"Expanded catalogue upload.","icon":"ShoppingBag","price":149,"price_usd":149,"price_inr":5000},{"value":"ecom-s-251-500","show_for":"ecommerce-starter","label":"251–500 products","desc":"Medium catalogue & categories.","icon":"LayoutGrid","price":249,"price_usd":249,"price_inr":10000},{"value":"ecom-s-500-plus","show_for":"ecommerce-starter","label":"500+ products / bulk import","desc":"CSV bulk import & setup.","icon":"Database","price":399,"price_usd":399,"price_inr":15000},{"value":"ecom-p-up-to-250","show_for":"ecommerce-pro","label":"Up to 250 products (Included)","desc":"Included in E-Commerce Professional.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"ecom-p-251-500","show_for":"ecommerce-pro","label":"251–500 products","desc":"Extra catalogue expansion.","icon":"ShoppingBag","price":149,"price_usd":149,"price_inr":5000},{"value":"ecom-p-501-1000","show_for":"ecommerce-pro","label":"501–1,000 products","desc":"Large multi-category catalogue.","icon":"LayoutGrid","price":249,"price_usd":249,"price_inr":10000},{"value":"ecom-p-1000-plus","show_for":"ecommerce-pro","label":"1,000+ products","desc":"Requires custom quotation.","icon":"Database","price":0,"price_usd":0,"price_inr":0,"custom_quote":true}]'::jsonb, 'project_type', 'local-shop,restaurant-cafe,ecommerce-starter,ecommerce-pro',
  FALSE, TRUE
),
(
  'design_status', 6, 'What level of design customization do you need?', 'Standard package design is included at ₹0 / $0.',
  'cards', '[{"value":"Standard Package Design","label":"Standard Package Design","desc":"Professional predefined layout customised to the business.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"Custom UI/UX Design","label":"Custom UI/UX Design","desc":"Custom visual design and tailored page layouts.","icon":"Palette","price":99,"price_usd":99,"price_inr":3000},{"value":"Premium Brand Kit + UI/UX","label":"Premium Brand Kit + UI/UX","desc":"Visual identity refinement, typography, colour system and custom UI/UX.","icon":"Wand2","price":179,"price_usd":179,"price_inr":6000,"fullWidth":true}]'::jsonb, '', '',
  TRUE, TRUE
),
(
  'design_vibe', 7, 'Which visual style fits your brand best?', 'All styles are included at ₹0 / $0.',
  'cards', '[{"value":"Minimal & Clean","label":"Minimal & Clean","desc":"Crisp spacing and effortless readability.","icon":"Sparkles","price":0,"price_usd":0,"price_inr":0},{"value":"Modern & Professional","label":"Modern & Professional","desc":"Polished layout designed for credibility.","icon":"Briefcase","price":0,"price_usd":0,"price_inr":0},{"value":"Premium Dark","label":"Premium Dark","desc":"High-contrast dark surfaces with bold accents.","icon":"Moon","price":0,"price_usd":0,"price_inr":0},{"value":"Liquid Glass","label":"Liquid Glass","desc":"Frosted translucent cards and soft gradients.","icon":"Layers","price":0,"price_usd":0,"price_inr":0},{"value":"Creative & Colorful","label":"Creative & Colorful","desc":"Vibrant visual energy for standout brands.","icon":"Palette","price":0,"price_usd":0,"price_inr":0},{"value":"Corporate Trust","label":"Corporate Trust","desc":"Structured enterprise-ready hierarchy.","icon":"Building2","price":0,"price_usd":0,"price_inr":0},{"value":"Elegant & Luxury","label":"Elegant & Luxury","desc":"Refined editorial typography and calm balance.","icon":"Award","price":0,"price_usd":0,"price_inr":0,"fullWidth":true}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'core_features', 8, 'Select any additional features you want to add', 'Features already included in your package show "Included · ₹0 / $0" and are never charged twice.',
  'multi_chips', '[{"value":"Admin Dashboard / CMS","label":"Admin Dashboard / CMS","icon":"ShieldCheck","cost":149,"cost_usd":149,"cost_inr":5000},{"value":"Payment Gateway","label":"Payment Gateway","icon":"CreditCard","cost":99,"cost_usd":99,"cost_inr":3000},{"value":"User Authentication","label":"User Authentication","icon":"KeyRound","cost":99,"cost_usd":99,"cost_inr":3000},{"value":"WhatsApp Integration","label":"WhatsApp Integration","icon":"MessageCircle","cost":29,"cost_usd":29,"cost_inr":500},{"value":"Booking Engine","label":"Booking Engine","icon":"Calendar","cost":179,"cost_usd":179,"cost_inr":5000},{"value":"AI Chatbot","label":"AI Chatbot","icon":"Bot","cost":249,"cost_usd":249,"cost_inr":8000},{"value":"Blog Module","label":"Blog Module","icon":"FileText","cost":99,"cost_usd":99,"cost_inr":3000},{"value":"Multi-language Support","label":"Multi-language Support","icon":"Globe","cost":99,"cost_usd":99,"cost_inr":3000},{"value":"Email / CRM Integration","label":"Email / CRM Integration","icon":"Mail","cost":149,"cost_usd":149,"cost_inr":4000},{"value":"Analytics / Meta Pixel","label":"Analytics / Meta Pixel","icon":"BarChart3","cost":39,"cost_usd":39,"cost_inr":1000},{"value":"API / Webhook Integration","label":"API / Webhook Integration","icon":"Code2","cost":149,"cost_usd":149,"cost_inr":3000},{"value":"Advanced SEO","label":"Advanced SEO","icon":"Search","cost":99,"cost_usd":99,"cost_inr":2500}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'advanced_architecture', 9, 'Do you need any advanced architecture upgrade?', 'Additional charges apply only if not already included in your selected package.',
  'cards', '[{"value":"ecom-basic","show_for":"ecommerce-starter,ecommerce-pro","label":"Basic Store Architecture","desc":"Included in your selected E-Commerce package.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"ecom-inventory","show_for":"ecommerce-starter","label":"Advanced Inventory","desc":"Low-stock alerts, SKUs & variant tracking.","icon":"Boxes","price":99,"price_usd":99,"price_inr":3000},{"value":"ecom-inventory-included","show_for":"ecommerce-pro","label":"Advanced Inventory (Included)","desc":"Already included in E-Commerce Professional.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"ecom-multivendor","show_for":"ecommerce-starter,ecommerce-pro","label":"Multi-vendor System","desc":"Vendor dashboards, payouts & commission rules.","icon":"Store","price":399,"price_usd":399,"price_inr":15000,"fullWidth":true},{"value":"booking-basic","show_for":"booking-portal","label":"Basic Booking System","desc":"Included in Booking & Appointment Portal.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"booking-staff","show_for":"booking-portal","label":"Multiple Staff / Providers","desc":"Assign bookings across multiple team members.","icon":"Users","price":99,"price_usd":99,"price_inr":3000},{"value":"booking-calendar","show_for":"booking-portal","label":"Advanced Calendar","desc":"Recurring slots, buffers & sync rules.","icon":"Calendar","price":99,"price_usd":99,"price_inr":3000},{"value":"saas-single","show_for":"web-app-saas","label":"Single Tenant MVP","desc":"Included in agreed base scope.","icon":"User","price":0,"price_usd":0,"price_inr":0},{"value":"saas-multi","show_for":"web-app-saas","label":"Multi-Tenant Architecture","desc":"Isolated workspaces, org billing & roles.","icon":"Building2","price":299,"price_usd":299,"price_inr":12000},{"value":"saas-team","show_for":"web-app-saas","label":"Team Workspace","desc":"Team invites, role permissions & shared views.","icon":"Users","price":199,"price_usd":199,"price_inr":8000},{"value":"clinic-basic","show_for":"clinic-doctor","label":"Basic Appointment Enquiry","desc":"Included in Clinic & Doctor Website.","icon":"CheckCircle2","price":0,"price_usd":0,"price_inr":0},{"value":"clinic-workflow","show_for":"clinic-doctor","label":"Advanced Booking Workflow","desc":"Automated slot confirmation & follow-up alerts.","icon":"Calendar","price":99,"price_usd":99,"price_inr":3000}]'::jsonb, 'project_type', 'ecommerce-starter,ecommerce-pro,booking-portal,web-app-saas,clinic-doctor',
  FALSE, TRUE
),
(
  'content_status', 10, 'Who is providing website text and content?', 'Choose whether you already have copy ready or need help polishing/writing it.',
  'radio', '[{"value":"Content Ready","label":"Content Ready","desc":"Client provides all text and images.","price":0,"price_usd":0,"price_inr":0},{"value":"Content Polishing","label":"Content Polishing","desc":"Improve and organise client-provided content.","price":49,"price_usd":49,"price_inr":1500},{"value":"Full SEO Copywriting","label":"Full SEO Copywriting","desc":"Create original page copy and search-friendly content.","price":129,"price_usd":129,"price_inr":4000}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'domain_hosting', 11, 'How would you like to handle domain & hosting setup?', 'Domain registration, hosting subscriptions, renewals & business email are billed separately at actual provider cost.',
  'radio', '[{"value":"Client Managed","label":"Client Managed","desc":"You manage domain & hosting; we deploy cleanly.","price":0,"price_usd":0,"price_inr":0},{"value":"Hosting Setup","label":"Hosting Setup","desc":"One-time deployment, DNS & SSL setup (where supported).","price":29,"price_usd":29,"price_inr":999},{"value":"Hosting Setup + Configuration","label":"Hosting Setup + Configuration","desc":"Deployment, DNS, SSL, CDN & performance config.","price":49,"price_usd":49,"price_inr":1500},{"value":"Business Hosting Setup","label":"Business Hosting Setup","desc":"Cloud setup, backups, staging & monitoring config.","price":99,"price_usd":99,"price_inr":3000}]'::jsonb, '', '',
  FALSE, TRUE
),
(
  'budget_timeline', 12, 'What is your preferred budget range & delivery timeline?', 'Your package timeline is preselected. Urgent delivery is evaluated and quoted manually (no automatic rush charge).',
  'budget_timeline', '{"show_budget":true,"budget_label":"Target Budget Range","minBudget":99,"maxBudget":10000,"stepBudget":50,"defaultBudget":499,"minBudgetInr":4000,"maxBudgetInr":400000,"stepBudgetInr":1000,"defaultBudgetInr":15000,"show_timeline":true,"timeline_label":"Preferred Delivery Timeline","timeline_required":true,"timelines":["3–5 Days","5–7 Days","7–10 Days","10–14 Days","2 Weeks","2–3 Weeks","3–5 Weeks","4–8 Weeks","Flexible"]}'::jsonb, '', '',
  TRUE, TRUE
),
(
  'reference_assets', 13, 'Share any reference website URLs, logos, or project files', 'Optional — upload PDF, PNG, JPG, JPEG, SVG, or DOCX (max 10 MB per file).',
  'file_upload', '{"upload_enabled":true,"upload_required":false,"upload_label":"Upload logo, design references, images, PDF documents, or project files","accepted":"PDF, PNG, JPG, JPEG, SVG, or DOCX","maxSizeMB":10,"url_enabled":true,"url_required":false,"url_label":"Reference Website URL","placeholder":"https://your-reference-website.com"}'::jsonb, '', '',
  FALSE, TRUE
),
(
  'contact_details', 14, 'Where should we send your estimate & official quotation?', 'Required fields help us reach you quickly with your Order ID and formal quote.',
  'contact_group', '{"fields":[{"key":"contact_name","label":"Full Name","type":"text","placeholder":"Your full name","enabled":true,"required":true,"locked":false},{"key":"contact_email","label":"Email Address","type":"email","placeholder":"you@company.com","enabled":true,"required":true,"locked":true},{"key":"contact_phone","label":"WhatsApp / Phone Number","type":"phone","placeholder":"+91 98765 43210","enabled":true,"required":true,"locked":false},{"key":"company_name","label":"Business / Brand Name","type":"text","placeholder":"e.g. Your Shop, Clinic, or Company Name","enabled":true,"required":false,"locked":false},{"key":"client_city","label":"City","type":"text","placeholder":"e.g. Kolkata / Mumbai / London","enabled":true,"required":false,"locked":false},{"key":"client_country","label":"Country","type":"text","placeholder":"e.g. India / United States / UK","enabled":true,"required":false,"locked":false},{"key":"project_description","label":"Project Description","type":"textarea","placeholder":"Briefly describe your business, products, or what you want to build...","enabled":true,"required":false,"locked":false},{"key":"project_notes","label":"Additional Notes","type":"textarea","placeholder":"Any special requirements, launch dates, or questions...","enabled":true,"required":false,"locked":false},{"key":"competitor_websites","label":"Competitor Websites","type":"text","placeholder":"e.g. https://example1.com, https://example2.com","enabled":true,"required":false,"locked":false}]}'::jsonb, '', '',
  TRUE, TRUE
)
ON CONFLICT (step_key) DO UPDATE SET
  step_order = EXCLUDED.step_order,
  prompt = EXCLUDED.prompt,
  helper_text = EXCLUDED.helper_text,
  input_type = EXCLUDED.input_type,
  options = EXCLUDED.options,
  depends_on_key = EXCLUDED.depends_on_key,
  depends_on_value = EXCLUDED.depends_on_value,
  is_required = EXCLUDED.is_required,
  is_active = EXCLUDED.is_active;

COMMIT;

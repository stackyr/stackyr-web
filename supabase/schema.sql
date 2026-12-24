-- ============================================================================
-- STACKYR Web — Complete Supabase Database Schema, RLS, Storage, RPC & Seeds
-- Run this script in the Supabase Dashboard -> SQL Editor
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 User Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT DEFAULT '',
  whatsapp TEXT DEFAULT '',
  location TEXT DEFAULT '',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing databases adding phone, whatsapp & location to user_profiles
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS whatsapp TEXT DEFAULT '';
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS location TEXT DEFAULT '';

-- 1.2 Site Settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name TEXT NOT NULL DEFAULT 'STACKYR Web',
  tagline TEXT NOT NULL DEFAULT 'Stacking Intelligence',
  seo_title TEXT NOT NULL DEFAULT 'STACKYR Web — Stacking Intelligence',
  seo_description TEXT NOT NULL DEFAULT 'Modern web agency & conversational AI client ordering platform for custom websites, e-commerce stores, booking portals, and SaaS web apps.',
  logo_url TEXT DEFAULT '',
  logo_dark_url TEXT DEFAULT '',
  icon_url TEXT DEFAULT '',
  favicon_url TEXT DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#2563EB',
  contact_email TEXT NOT NULL DEFAULT 'hello@stackyrweb.com',
  admin_notification_email TEXT NOT NULL DEFAULT 'admin@stackyrweb.com',
  phone TEXT NOT NULL DEFAULT '+1 (415) 890-3342',
  whatsapp TEXT NOT NULL DEFAULT '+14158903342',
  address TEXT NOT NULL DEFAULT '548 Market St, San Francisco, CA 94104',
  working_hours TEXT NOT NULL DEFAULT 'Mon–Fri, 9:00 AM – 6:00 PM PST',
  social_links JSONB NOT NULL DEFAULT '[{"label":"X / Twitter","url":"https://x.com"},{"label":"LinkedIn","url":"https://linkedin.com"},{"label":"GitHub","url":"https://github.com"}]'::jsonb,
  banner_text TEXT DEFAULT 'Now booking Q1/Q2 2026 product sprints — get a confirmed quote in 4 hours.',
  banner_active BOOLEAN NOT NULL DEFAULT FALSE,
  banner_style TEXT DEFAULT 'info',
  banner_link TEXT DEFAULT '',
  footer_text TEXT NOT NULL DEFAULT '© 2026 STACKYR Web. All rights reserved.',
  default_signatory_name TEXT DEFAULT '',
  default_signatory_role TEXT DEFAULT 'Authorized Signatory',
  default_signature_url TEXT DEFAULT '',
  default_stamp_url TEXT DEFAULT '',
  site_mode TEXT NOT NULL DEFAULT 'live' CHECK (site_mode IN ('live', 'coming_soon', 'maintenance')),
  maintenance_title TEXT DEFAULT '',
  maintenance_message TEXT DEFAULT '',
  launch_at TIMESTAMPTZ NULL,
  notify_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing databases adding default Quotation Signature & Stamp columns
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS default_signatory_name TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS default_signatory_role TEXT DEFAULT 'Authorized Signatory';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS default_signature_url TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS default_stamp_url TEXT DEFAULT '';

-- Safe migration for Coming Soon / Maintenance Mode
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS site_mode TEXT NOT NULL DEFAULT 'live';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS maintenance_title TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS maintenance_message TEXT DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS launch_at TIMESTAMPTZ NULL;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS notify_enabled BOOLEAN NOT NULL DEFAULT TRUE;

-- Safe migration for Announcement Banner style & link
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS banner_style TEXT DEFAULT 'info';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS banner_link TEXT DEFAULT '';

-- Safe migration for dual INR/USD pricing on services
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS base_price_inr NUMERIC DEFAULT 0;

-- Safe migration for Coupon tracking on orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS coupon_code TEXT DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC DEFAULT 0;

-- 1.8 Coupons & Discount Codes (Public + Secret)
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC NOT NULL DEFAULT 10 CHECK (discount_value > 0),
  min_order_amount NUMERIC NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount NUMERIC NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'secret')),
  show_in_banner BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_popup BOOLEAN NOT NULL DEFAULT FALSE,
  max_uses INTEGER NULL,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Services
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'websites',
  short_desc TEXT NOT NULL DEFAULT '',
  full_desc TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'Globe',
  base_price NUMERIC NOT NULL DEFAULT 0,
  base_price_inr NUMERIC DEFAULT 0,
  timeline TEXT NOT NULL DEFAULT '2–4 Weeks',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.4 Site Pages & Legal CMS
CREATE TABLE IF NOT EXISTS public.site_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  content_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  content_markdown TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Conversational Form Steps
CREATE TABLE IF NOT EXISTS public.form_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_key TEXT UNIQUE NOT NULL,
  step_order INTEGER NOT NULL DEFAULT 1,
  prompt TEXT NOT NULL,
  helper_text TEXT NOT NULL DEFAULT '',
  input_type TEXT NOT NULL DEFAULT 'cards' CHECK (input_type IN (
    'cards', 'multi_chips', 'radio', 'select',
    'budget_timeline', 'file_upload', 'contact_group',
    'text', 'textarea', 'email', 'phone', 'number', 'url', 'date', 'checkbox'
  )),
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  depends_on_key TEXT DEFAULT '',
  depends_on_value TEXT DEFAULT '',
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing databases: allow all 15 Form Builder input types
ALTER TABLE public.form_steps DROP CONSTRAINT IF EXISTS form_steps_input_type_check;
ALTER TABLE public.form_steps ADD CONSTRAINT form_steps_input_type_check CHECK (input_type IN (
  'cards', 'multi_chips', 'radio', 'select',
  'budget_timeline', 'file_upload', 'contact_group',
  'text', 'textarea', 'email', 'phone', 'number', 'url', 'date', 'checkbox'
));

-- 1.6 Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  service_slug TEXT NOT NULL DEFAULT '',
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT DEFAULT '',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  budget TEXT DEFAULT '',
  timeline TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Received' CHECK (status IN ('Received', 'Reviewing', 'Approved', 'In Progress', 'Testing', 'Delivered', 'Cancelled')),
  status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  quote_amount NUMERIC NULL,
  quotation_data JSONB NULL,
  quotation_pdf_path TEXT DEFAULT '',
  quotation_sent_at TIMESTAMPTZ NULL,
  quotation_expires_at TIMESTAMPTZ NULL,
  client_signed_at TIMESTAMPTZ NULL,
  admin_message TEXT DEFAULT '',
  internal_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing databases adding Quotation Builder & Digital Signature columns
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quotation_data JSONB NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quotation_pdf_path TEXT DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quotation_sent_at TIMESTAMPTZ NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quotation_expires_at TIMESTAMPTZ NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS client_signed_at TIMESTAMPTZ NULL;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('Received', 'Reviewing', 'Approved', 'In Progress', 'Testing', 'Delivered', 'Cancelled'));

-- 1.7 Contact Messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Security-definer helper to check admin role without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Auto-update updated_at column
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_site_settings_updated ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated
BEFORE UPDATE ON public.site_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_pages_updated ON public.site_pages;
CREATE TRIGGER trg_site_pages_updated
BEFORE UPDATE ON public.site_pages
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_form_steps_updated ON public.form_steps;
CREATE TRIGGER trg_form_steps_updated
BEFORE UPDATE ON public.form_steps
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated ON public.orders;
CREATE TRIGGER trg_orders_updated
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create user_profiles row on new auth.users signup (Google OAuth or Email OTP)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name, phone, whatsapp, location, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'whatsapp', NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'location', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture', ''),
    'client'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.user_profiles.full_name),
    phone = COALESCE(NULLIF(EXCLUDED.phone, ''), public.user_profiles.phone),
    whatsapp = COALESCE(NULLIF(EXCLUDED.whatsapp, ''), public.user_profiles.whatsapp),
    location = COALESCE(NULLIF(EXCLUDED.location, ''), public.user_profiles.location),
    avatar_url = COALESCE(NULLIF(EXCLUDED.avatar_url, ''), public.user_profiles.avatar_url);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 3. STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('brand-assets', 'brand-assets', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

INSERT INTO storage.buckets (id, name, public)
VALUES ('order-attachments', 'order-attachments', FALSE)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

-- brand-assets: public read; admin write/delete
DROP POLICY IF EXISTS "Public read brand assets" ON storage.objects;
CREATE POLICY "Public read brand assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Admin upload brand assets" ON storage.objects;
CREATE POLICY "Admin upload brand assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'brand-assets' AND public.is_admin());

DROP POLICY IF EXISTS "Admin update brand assets" ON storage.objects;
CREATE POLICY "Admin update brand assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'brand-assets' AND public.is_admin())
WITH CHECK (bucket_id = 'brand-assets' AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete brand assets" ON storage.objects;
CREATE POLICY "Admin delete brand assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'brand-assets' AND public.is_admin());

-- order-attachments: authenticated client upload only; admin read/delete
DROP POLICY IF EXISTS "Anyone upload order attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload order attachments" ON storage.objects;
CREATE POLICY "Authenticated upload order attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'order-attachments');

DROP POLICY IF EXISTS "Admin read order attachments" ON storage.objects;
CREATE POLICY "Admin read order attachments"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'order-attachments' AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete order attachments" ON storage.objects;
CREATE POLICY "Admin delete order attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'order-attachments' AND public.is_admin());

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- user_profiles
DROP POLICY IF EXISTS "Users read own profile" ON public.user_profiles;
CREATE POLICY "Users read own profile"
ON public.user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users update own profile metadata" ON public.user_profiles;
CREATE POLICY "Users update own profile metadata"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (id = auth.uid() OR public.is_admin())
WITH CHECK (
  public.is_admin()
  OR (id = auth.uid() AND role = (SELECT up.role FROM public.user_profiles up WHERE up.id = auth.uid()))
);

DROP POLICY IF EXISTS "Admin full access user_profiles" ON public.user_profiles;
CREATE POLICY "Admin full access user_profiles"
ON public.user_profiles FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- site_settings
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
ON public.site_settings FOR SELECT
TO anon, authenticated
USING (TRUE);

DROP POLICY IF EXISTS "Admin manage site_settings" ON public.site_settings;
CREATE POLICY "Admin manage site_settings"
ON public.site_settings FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- services
DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services"
ON public.services FOR SELECT
TO anon, authenticated
USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage services" ON public.services;
CREATE POLICY "Admin manage services"
ON public.services FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- site_pages
DROP POLICY IF EXISTS "Public read published site_pages" ON public.site_pages;
CREATE POLICY "Public read published site_pages"
ON public.site_pages FOR SELECT
TO anon, authenticated
USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage site_pages" ON public.site_pages;
CREATE POLICY "Admin manage site_pages"
ON public.site_pages FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- form_steps
DROP POLICY IF EXISTS "Public read active form_steps" ON public.form_steps;
CREATE POLICY "Public read active form_steps"
ON public.form_steps FOR SELECT
TO anon, authenticated
USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage form_steps" ON public.form_steps;
CREATE POLICY "Admin manage form_steps"
ON public.form_steps FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- orders (strictly authenticated owner only — ZERO cross-account email spoofing or leakage)
DROP POLICY IF EXISTS "Public insert orders" ON public.orders;
DROP POLICY IF EXISTS "Authenticated insert own orders" ON public.orders;
CREATE POLICY "Authenticated insert own orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND LOWER(TRIM(client_email)) = LOWER(TRIM(COALESCE(auth.email(), '')))
);

DROP POLICY IF EXISTS "Client read own orders" ON public.orders;
CREATE POLICY "Client read own orders"
ON public.orders FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admin manage orders" ON public.orders;
CREATE POLICY "Admin manage orders"
ON public.orders FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- contact_messages
DROP POLICY IF EXISTS "Public insert contact_messages" ON public.contact_messages;
CREATE POLICY "Public insert contact_messages"
ON public.contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Admin manage contact_messages" ON public.contact_messages;
CREATE POLICY "Admin manage contact_messages"
ON public.contact_messages FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ============================================================================
-- 4.1 SCHEMA & TABLE GRANTS (Required alongside RLS for PostgREST anon/auth)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Anon privileges (strictly read public config/catalog, insert contact messages only)
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT ON public.services TO anon;
GRANT SELECT ON public.site_pages TO anon;
GRANT SELECT ON public.form_steps TO anon;
GRANT SELECT ON public.coupons TO anon;
REVOKE INSERT ON public.orders FROM anon;
GRANT INSERT ON public.contact_messages TO anon;

-- Authenticated privileges (RLS enforces client vs admin access on every row)
GRANT ALL ON public.site_settings TO authenticated;
GRANT ALL ON public.services TO authenticated;
GRANT ALL ON public.site_pages TO authenticated;
GRANT ALL ON public.form_steps TO authenticated;
GRANT ALL ON public.orders TO authenticated;
GRANT ALL ON public.contact_messages TO authenticated;
GRANT ALL ON public.user_profiles TO authenticated;
GRANT ALL ON public.coupons TO authenticated;

-- ============================================================================
-- 5. SAFE PUBLIC TRACKING, QUOTATION APPROVAL & 7-DAY AUTO-CANCEL RPCS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.auto_cancel_expired_quotations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.orders
  SET
    status = 'Cancelled',
    status_history = COALESCE(status_history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'status', 'Cancelled',
        'note', 'Auto-cancelled: Quotation was not signed within 7 days.',
        'timestamp', NOW()
      )
    ),
    updated_at = NOW()
  WHERE quotation_expires_at IS NOT NULL
    AND quotation_expires_at < NOW()
    AND client_signed_at IS NULL
    AND status IN ('Received', 'Reviewing');

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.auto_cancel_expired_quotations() TO anon, authenticated;

DROP FUNCTION IF EXISTS public.track_order(TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.track_order(p_order_code TEXT, p_email TEXT)
RETURNS TABLE (
  id UUID,
  order_code TEXT,
  service_slug TEXT,
  client_name TEXT,
  answers JSONB,
  budget TEXT,
  timeline TEXT,
  status TEXT,
  status_history JSONB,
  quote_amount NUMERIC,
  quotation_data JSONB,
  quotation_pdf_path TEXT,
  quotation_sent_at TIMESTAMPTZ,
  quotation_expires_at TIMESTAMPTZ,
  client_signed_at TIMESTAMPTZ,
  admin_message TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.auto_cancel_expired_quotations();

  RETURN QUERY
  SELECT
    o.id,
    o.order_code,
    o.service_slug,
    o.client_name,
    o.answers,
    o.budget,
    o.timeline,
    o.status,
    o.status_history,
    o.quote_amount,
    o.quotation_data,
    o.quotation_pdf_path,
    o.quotation_sent_at,
    o.quotation_expires_at,
    o.client_signed_at,
    o.admin_message,
    o.created_at,
    o.updated_at
  FROM public.orders o
  WHERE LOWER(TRIM(o.order_code)) = LOWER(TRIM(p_order_code))
    AND LOWER(TRIM(o.client_email)) = LOWER(TRIM(p_email))
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_order(TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 5.1 QUOTATION E-SIGNATURE BCRYPT OTP TABLE (Server-only via SECURITY DEFINER)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.quotation_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.quotation_otps ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quotation_otps FROM anon, authenticated;

-- Called ONLY by Edge Function (service_role) to store a bcrypt-hashed 6-digit OTP
CREATE OR REPLACE FUNCTION public.create_quotation_otp(
  p_order_code TEXT,
  p_email TEXT,
  p_otp_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_last_sent TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_order
  FROM public.orders o
  WHERE LOWER(TRIM(o.order_code)) = LOWER(TRIM(p_order_code))
    AND LOWER(TRIM(o.client_email)) = LOWER(TRIM(p_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Order not found or email mismatch.');
  END IF;

  IF v_order.status = 'Cancelled' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This order was cancelled.');
  END IF;

  IF v_order.quotation_data IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No quotation is ready for signature yet.');
  END IF;

  IF v_order.quotation_expires_at IS NOT NULL AND v_order.quotation_expires_at < NOW() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This quotation expired after 7 days.');
  END IF;

  IF v_order.client_signed_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This quotation is already signed and approved.');
  END IF;

  -- 60-second rate-limit cooldown against OTP spam
  SELECT q.last_sent_at INTO v_last_sent
  FROM public.quotation_otps q
  WHERE q.order_id = v_order.id
    AND q.used_at IS NULL
  ORDER BY q.created_at DESC
  LIMIT 1;

  IF v_last_sent IS NOT NULL AND v_last_sent > NOW() - INTERVAL '60 seconds' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please wait 60 seconds before requesting another OTP.');
  END IF;

  -- Invalidate any previous unused OTPs for this order
  UPDATE public.quotation_otps SET used_at = NOW()
  WHERE order_id = v_order.id AND used_at IS NULL;

  -- Hash the 6-digit OTP using bcrypt (cost 10) via pgcrypto
  INSERT INTO public.quotation_otps (order_id, email, otp_hash, expires_at, last_sent_at)
  VALUES (
    v_order.id,
    LOWER(TRIM(p_email)),
    extensions.crypt(TRIM(p_otp_code), extensions.gen_salt('bf', 10)),
    NOW() + INTERVAL '10 minutes',
    NOW()
  );

  RETURN jsonb_build_object(
    'ok', true,
    'client_name', v_order.client_name,
    'quote_number', COALESCE(v_order.quotation_data ->> 'quote_number', 'QTN-' || v_order.order_code)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_quotation_otp(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_quotation_otp(TEXT, TEXT, TEXT) TO service_role;

DROP FUNCTION IF EXISTS public.approve_quotation(TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.approve_quotation(
  p_order_code TEXT,
  p_email TEXT,
  p_client_signature TEXT,
  p_signer_name TEXT,
  p_otp_code TEXT DEFAULT ''
)
RETURNS TABLE (
  id UUID,
  order_code TEXT,
  status TEXT,
  status_history JSONB,
  quotation_data JSONB,
  client_signed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_otp public.quotation_otps%ROWTYPE;
BEGIN
  PERFORM public.auto_cancel_expired_quotations();

  IF TRIM(COALESCE(p_otp_code, '')) !~ '^\d{6}$' THEN
    RAISE EXCEPTION 'Please enter the valid 6-digit OTP sent to your email.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders o
  WHERE LOWER(TRIM(o.order_code)) = LOWER(TRIM(p_order_code))
    AND LOWER(TRIM(o.client_email)) = LOWER(TRIM(p_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or email mismatch.';
  END IF;

  IF v_order.status = 'Cancelled' THEN
    RAISE EXCEPTION 'This quotation has expired or was cancelled.';
  END IF;

  IF v_order.quotation_expires_at IS NOT NULL AND v_order.quotation_expires_at < NOW() THEN
    RAISE EXCEPTION 'This quotation expired after 7 days without signature.';
  END IF;

  IF v_order.quotation_data IS NULL THEN
    RAISE EXCEPTION 'No quotation is available to sign yet.';
  END IF;

  IF v_order.client_signed_at IS NOT NULL THEN
    RAISE EXCEPTION 'This quotation has already been signed and approved.';
  END IF;

  -- Verify bcrypt-hashed OTP with expiry & 5-attempt brute-force lockout
  SELECT * INTO v_otp
  FROM public.quotation_otps q
  WHERE q.order_id = v_order.id
    AND q.used_at IS NULL
  ORDER BY q.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active OTP found. Please request a verification OTP first.';
  END IF;

  IF v_otp.expires_at < NOW() THEN
    UPDATE public.quotation_otps q SET used_at = NOW() WHERE q.id = v_otp.id;
    RAISE EXCEPTION 'OTP expired after 10 minutes. Please request a new code.';
  END IF;

  IF v_otp.attempts >= 5 THEN
    UPDATE public.quotation_otps q SET used_at = NOW() WHERE q.id = v_otp.id;
    RAISE EXCEPTION 'Too many wrong attempts. Please request a new OTP.';
  END IF;

  IF extensions.crypt(TRIM(p_otp_code), v_otp.otp_hash) <> v_otp.otp_hash THEN
    UPDATE public.quotation_otps q SET attempts = q.attempts + 1 WHERE q.id = v_otp.id;
    RAISE EXCEPTION 'Incorrect OTP code. Please check your email and try again.';
  END IF;

  -- Mark OTP consumed (single-use)
  UPDATE public.quotation_otps q SET used_at = NOW() WHERE q.id = v_otp.id;

  UPDATE public.orders o
  SET
    status = 'Approved',
    client_signed_at = NOW(),
    quotation_data = COALESCE(o.quotation_data, '{}'::jsonb) || jsonb_build_object(
      'client_signature', p_client_signature,
      'client_signer_name', TRIM(p_signer_name),
      'client_signed_at', NOW(),
      'otp_verified', TRUE
    ),
    status_history = COALESCE(o.status_history, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'status', 'Approved',
        'note', 'Quotation OTP-verified, digitally signed and confirmed by ' || TRIM(p_signer_name),
        'timestamp', NOW()
      )
    ),
    updated_at = NOW()
  WHERE o.id = v_order.id
  RETURNING o.id, o.order_code, o.status, o.status_history, o.quotation_data, o.client_signed_at
  INTO id, order_code, status, status_history, quotation_data, client_signed_at;

  RETURN NEXT;
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_quotation(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 5.2 ADMIN USER ROLE MANAGEMENT RPC (Prevents self-demotion & last-admin lockout)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_user_id UUID,
  p_role TEXT
)
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_role TEXT := LOWER(TRIM(COALESCE(p_role, '')));
  v_target public.user_profiles%ROWTYPE;
  v_admin_count INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required.';
  END IF;

  IF v_clean_role NOT IN ('client', 'admin') THEN
    RAISE EXCEPTION 'Invalid role. Allowed values: client, admin.';
  END IF;

  SELECT * INTO v_target
  FROM public.user_profiles up
  WHERE up.id = p_user_id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found.';
  END IF;

  IF v_target.id = auth.uid() AND v_clean_role <> 'admin' THEN
    RAISE EXCEPTION 'You cannot remove your own admin role.';
  END IF;

  IF v_target.role = 'admin' AND v_clean_role = 'client' THEN
    SELECT COUNT(*) INTO v_admin_count
    FROM public.user_profiles up
    WHERE up.role = 'admin';
    IF v_admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot demote the last remaining admin.';
    END IF;
  END IF;

  UPDATE public.user_profiles up
  SET role = v_clean_role
  WHERE up.id = p_user_id
  RETURNING up.id, up.email, up.full_name, up.role
  INTO id, email, full_name, role;

  RETURN NEXT;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;

-- coupons (secret coupons are NEVER exposed via public SELECT — validated only via RPC)
DROP POLICY IF EXISTS "Public read active public coupons" ON public.coupons;
CREATE POLICY "Public read active public coupons"
ON public.coupons FOR SELECT
TO anon, authenticated
USING (
  (is_active = TRUE AND visibility = 'public' AND (expires_at IS NULL OR expires_at > NOW()))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admin manage coupons" ON public.coupons;
CREATE POLICY "Admin manage coupons"
ON public.coupons FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Server-side coupon validator (works for BOTH public & secret codes without exposing secret list)
CREATE OR REPLACE FUNCTION public.validate_coupon(
  p_code TEXT,
  p_order_amount NUMERIC DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT := UPPER(TRIM(COALESCE(p_code, '')));
  v_coupon public.coupons%ROWTYPE;
  v_amount NUMERIC := GREATEST(0, COALESCE(p_order_amount, 0));
  v_discount NUMERIC := 0;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Please enter a coupon code.');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons c
  WHERE UPPER(TRIM(c.code)) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Invalid coupon code.');
  END IF;

  IF NOT v_coupon.is_active THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon is currently paused.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < NOW() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has reached its usage limit.');
  END IF;

  IF v_amount > 0 AND v_amount < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'message', 'Minimum order of $' || TO_CHAR(v_coupon.min_order_amount, 'FM999,999,990') || ' required for this code.'
    );
  END IF;

  IF v_coupon.discount_type = 'percent' THEN
    v_discount := ROUND((v_amount * v_coupon.discount_value / 100.0)::numeric, 2);
    IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
      v_discount := v_coupon.max_discount;
    END IF;
  ELSE
    v_discount := v_coupon.discount_value;
  END IF;

  IF v_amount > 0 AND v_discount > v_amount THEN
    v_discount := v_amount;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'title', v_coupon.title,
    'description', v_coupon.description,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'max_discount', v_coupon.max_discount,
    'min_order_amount', v_coupon.min_order_amount,
    'discount_amount', v_discount,
    'final_amount', GREATEST(0, v_amount - v_discount),
    'message', 'Coupon ' || v_coupon.code || ' applied!'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_coupon(TEXT, NUMERIC) TO anon, authenticated;

-- Increment coupon usage count on order creation
CREATE OR REPLACE FUNCTION public.redeem_coupon(p_code TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.coupons
  SET used_count = used_count + 1,
      updated_at = NOW()
  WHERE UPPER(TRIM(code)) = UPPER(TRIM(COALESCE(p_code, '')))
    AND is_active = TRUE
    AND (max_uses IS NULL OR used_count < max_uses);
END;
$$;

GRANT EXECUTE ON FUNCTION public.redeem_coupon(TEXT) TO authenticated;

-- Enable Realtime on orders and contact_messages (idempotent)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.contact_messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 6. SEED DATA
-- ============================================================================

-- 6.1 Default Site Settings
INSERT INTO public.site_settings (
  id, site_name, tagline, seo_title, seo_description, accent_color,
  contact_email, admin_notification_email, phone, whatsapp, address, working_hours,
  social_links, banner_text, banner_active, footer_text
) VALUES (
  1,
  'STACKYR Web',
  'Stacking Intelligence',
  'STACKYR Web — Stacking Intelligence',
  'Build modern websites, e-commerce stores, booking portals, and full-stack SaaS web apps through our conversational AI order studio.',
  '#2563EB',
  'hello@stackyrweb.com',
  'admin@stackyrweb.com',
  '+1 (415) 890-3342',
  '+14158903342',
  '548 Market St, San Francisco, CA 94104',
  'Mon–Fri, 9:00 AM – 6:00 PM PST',
  '[
    {"label": "X / Twitter", "url": "https://x.com"},
    {"label": "LinkedIn", "url": "https://linkedin.com"},
    {"label": "GitHub", "url": "https://github.com"}
  ]'::jsonb,
  'Now booking Q1 2026 sprints — scope your build in 2 minutes and lock in a 4-hour architect quote.',
  FALSE,
  '© 2026 STACKYR Web. All rights reserved.'
) ON CONFLICT (id) DO NOTHING;

-- 6.2 Starter Services (8 web-only packages — dual INR & USD pricing, zero native mobile apps)
INSERT INTO public.services (slug, title, category, short_desc, full_desc, icon, base_price, base_price_inr, timeline, features, is_featured, is_active, sort_order)
VALUES
(
  'business-website',
  'Business Website',
  'websites',
  'Ideal for startups, agencies, and service brands needing fast conversion.',
  'A custom-engineered, high-converting brand and marketing website built with modern frontend architecture, technical SEO, headless CMS editing, and smooth animations.',
  'Globe',
  899,
  39999,
  '2–3 Weeks',
  '["Up to 6 custom pages", "Responsive UI & CMS", "Technical SEO & analytics", "30-day launch support"]'::jsonb,
  TRUE,
  TRUE,
  1
),
(
  'landing-page',
  'Landing Page / Funnel',
  'websites',
  'High-converting single-page launch site for ads, campaigns, and waitlists.',
  'Conversion-engineered landing page designed for fast mobile loads, sharp copy hierarchy, lead capture forms, WhatsApp integration, and pixel/GA4 tracking.',
  'Zap',
  399,
  14999,
  '7–10 Days',
  '["Conversion-focused single page", "Lead & WhatsApp capture", "GA4 & Meta Pixel setup", "Fast mobile performance"]'::jsonb,
  TRUE,
  TRUE,
  2
),
(
  'e-commerce-store',
  'E-Commerce Web Store',
  'ecommerce',
  'Bespoke online storefront engineered for higher conversion and smooth checkout.',
  'Custom online web store with fast product discovery, frictionless checkout, Razorpay/Stripe integration, inventory sync, and automated order notifications.',
  'ShoppingBag',
  1599,
  69999,
  '3–4 Weeks',
  '["Custom product & cart UI", "Razorpay / Stripe checkout", "Inventory & invoice automation", "Order email & WhatsApp alerts"]'::jsonb,
  TRUE,
  TRUE,
  3
),
(
  'web-app-saas',
  'Web App / SaaS',
  'webapps',
  'Full-stack SaaS MVP, client portal, or internal operations web platform.',
  'Production-ready web application or multi-tenant SaaS platform complete with authentication, role-based access control, subscription billing, interactive dashboards, and REST/GraphQL APIs.',
  'Boxes',
  2999,
  124999,
  '4–8 Weeks',
  '["Auth, RBAC & workspaces", "Subscription billing engine", "Admin dashboard & APIs", "CI/CD & cloud deployment"]'::jsonb,
  TRUE,
  TRUE,
  4
),
(
  'booking-portal',
  'Booking / Directory Portal',
  'webapps',
  'Appointments, listings, availability calendars, and automated confirmations.',
  'Custom web portal for clinics, salons, tutors, consultants, and service marketplaces with real-time slot management, online deposits, and email/WhatsApp reminders.',
  'Calendar',
  1499,
  64999,
  '3–5 Weeks',
  '["Slot & availability calendar", "Online booking & payments", "Admin listing management", "Email & WhatsApp reminders"]'::jsonb,
  FALSE,
  TRUE,
  5
),
(
  'portfolio-website',
  'Portfolio / Personal Brand',
  'websites',
  'Editorial showcase for creators, studios, coaches, and consultants.',
  'Fast, visually memorable personal brand or studio portfolio website featuring case studies, testimonials, lead capture, and polished micro-interactions.',
  'Sparkles',
  499,
  21999,
  '1–2 Weeks',
  '["Custom editorial layout", "Project case study pages", "Contact & booking CTA", "SEO & fast image delivery"]'::jsonb,
  FALSE,
  TRUE,
  6
),
(
  'blog-cms-portal',
  'Blog / News / CMS Portal',
  'cms',
  'Content-first website with fast publishing, search, and technical SEO.',
  'High-speed editorial blog, magazine, or knowledge portal with easy CMS publishing, categories, author profiles, search, newsletter capture, and schema markup.',
  'FileText',
  699,
  29999,
  '2–3 Weeks',
  '["Admin CMS editor", "Categories, tags & search", "Article SEO & schema", "Newsletter integration"]'::jsonb,
  FALSE,
  TRUE,
  7
),
(
  'website-redesign',
  'Redesign & Speed Upgrade',
  'redesign',
  'Modernize an existing website with fresh UI and Core Web Vitals.',
  'Complete visual overhaul and performance optimization of your existing website—preserving SEO rankings with 301 redirects while boosting mobile speed and conversions.',
  'Wand2',
  799,
  34999,
  '2–3 Weeks',
  '["Modern UI/UX refresh", "Core Web Vitals boost", "SEO-safe 301 redirects", "Responsive mobile polish"]'::jsonb,
  FALSE,
  TRUE,
  8
)
ON CONFLICT (slug) DO NOTHING;

-- 6.3 Starter Conversational Form Steps (14 market-calibrated web-only steps, separate INR & USD pricing)
INSERT INTO public.form_steps (step_key, step_order, prompt, helper_text, input_type, options, depends_on_key, depends_on_value, is_required, is_active)
VALUES
(
  'project_type',
  1,
  'What type of website or web app are we building for you?',
  'Choose the closest web category to calibrate your live quotation estimate.',
  'cards',
  '[
    {"value": "business-website", "label": "Business / Corporate Website", "desc": "Modern brand website built to convert visitors into leads.", "icon": "Globe", "price": 899, "price_usd": 899, "price_inr": 39999},
    {"value": "landing-page", "label": "Landing Page / Funnel", "desc": "High-converting single page for ads, launches, or campaigns.", "icon": "Zap", "price": 399, "price_usd": 399, "price_inr": 14999},
    {"value": "e-commerce-store", "label": "E-Commerce Web Store", "desc": "Online storefront with catalog, cart, checkout & payment gateway.", "icon": "ShoppingBag", "price": 1599, "price_usd": 1599, "price_inr": 69999},
    {"value": "web-app-saas", "label": "Custom Web App / SaaS", "desc": "Full-stack web platform with auth, dashboards, billing & APIs.", "icon": "Boxes", "price": 2999, "price_usd": 2999, "price_inr": 124999},
    {"value": "booking-portal", "label": "Booking / Directory Portal", "desc": "Appointments, listings, availability calendars & confirmations.", "icon": "Calendar", "price": 1499, "price_usd": 1499, "price_inr": 64999},
    {"value": "portfolio-website", "label": "Portfolio / Personal Brand", "desc": "Editorial showcase for creators, studios, coaches & consultants.", "icon": "Sparkles", "price": 499, "price_usd": 499, "price_inr": 21999},
    {"value": "blog-cms-portal", "label": "Blog / News / CMS Portal", "desc": "Content-first website with fast publishing, search & SEO.", "icon": "FileText", "price": 699, "price_usd": 699, "price_inr": 29999},
    {"value": "website-redesign", "label": "Redesign & Speed Upgrade", "desc": "Modernize an existing website with fresh UI & Core Web Vitals.", "icon": "Wand2", "price": 799, "price_usd": 799, "price_inr": 34999}
  ]'::jsonb,
  '', '', TRUE, TRUE
),
(
  'business_goal',
  2,
  'What is the #1 goal for this website?',
  'Helps us structure conversion flows and recommend the right stack.',
  'radio',
  '[
    {"value": "leads", "label": "Generate Leads & Inquiries", "desc": "Forms, WhatsApp CTA, call bookings & high-converting landing flow.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "sales", "label": "Sell Products or Digital Goods Online", "desc": "Checkout, Razorpay/Stripe, shipping, invoices & order tracking.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "saas_mvp", "label": "Launch a Web App / SaaS MVP", "desc": "User accounts, subscriptions, dashboards & scalable backend.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "bookings", "label": "Accept Bookings or Appointments", "desc": "Time slots, calendar sync, automated email/WhatsApp reminders.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "brand", "label": "Build Brand Authority & Portfolio", "desc": "Premium visual identity, speed, trust badges & case studies.", "price": 0, "price_usd": 0, "price_inr": 0}
  ]'::jsonb,
  '', '', FALSE, TRUE
),
(
  'pages_scope',
  3,
  'Roughly how many pages or web screens do you need?',
  'Includes Home, About, Services, Contact, Dashboard views, etc.',
  'cards',
  '[
    {"value": "1-page", "label": "1 Page (Single Scroll)", "desc": "Focused landing page or campaign funnel.", "icon": "FileText", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "3-5-pages", "label": "3–5 Core Pages", "desc": "Ideal starter website scope.", "icon": "Layers", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "6-10-pages", "label": "6–10 Pages", "desc": "Growing business site with extra landing pages.", "icon": "LayoutGrid", "price": 260, "price_usd": 260, "price_inr": 12000},
    {"value": "11-20-pages", "label": "11–20 Pages / Views", "desc": "Rich corporate site or multi-view web portal.", "icon": "Boxes", "price": 540, "price_usd": 540, "price_inr": 25000},
    {"value": "20-plus-pages", "label": "20+ Pages / Full Web App", "desc": "Large content portal or complex SaaS interface.", "icon": "Database", "price": 980, "price_usd": 980, "price_inr": 45000, "fullWidth": true}
  ]'::jsonb,
  '', '', TRUE, TRUE
),
(
  'preferred_stack',
  4,
  'Do you have a preferred platform or tech stack?',
  'No worries if unsure — we recommend the fastest, most maintainable option for your quote.',
  'radio',
  '[
    {"value": "recommend", "label": "No Preference — Recommend Best for Me", "desc": "We pick the ideal stack based on your budget, speed & scale.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "custom_react", "label": "Custom Code (React / Next.js / Supabase)", "desc": "Ultra-fast, scalable, 100% ownership with zero plugin bloat.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "shopify", "label": "Shopify (For E-Commerce)", "desc": "Best for D2C brands needing quick inventory & shipping apps.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "wordpress_webflow", "label": "WordPress / Webflow CMS", "desc": "Great for content-heavy marketing teams & easy blog edits.", "price": 0, "price_usd": 0, "price_inr": 0}
  ]'::jsonb,
  '', '', FALSE, TRUE
),
(
  'ecommerce_catalog',
  5,
  'How large is your product catalog & store setup?',
  'Shown only for E-Commerce Web Stores — helps us quote product upload & migration accurately.',
  'cards',
  '[
    {"value": "up_to_50", "label": "Up to 50 Products", "desc": "Starter D2C store with clean categories & checkout.", "icon": "ShoppingBag", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "50_to_250", "label": "50–250 Products + Filters", "desc": "Advanced variants, search filters & shipping automation.", "icon": "LayoutGrid", "price": 320, "price_usd": 320, "price_inr": 14000},
    {"value": "250_plus", "label": "250+ Products / CSV & ERP Sync", "desc": "Large catalog migration, bulk import & inventory sync.", "icon": "Database", "price": 690, "price_usd": 690, "price_inr": 30000, "fullWidth": true}
  ]'::jsonb,
  'project_type', 'e-commerce-store', FALSE, TRUE
),
(
  'design_status',
  6,
  'Do you already have UI designs or branding ready?',
  'Saves cost if you bring Figma files; or we craft everything from scratch.',
  'cards',
  '[
    {"value": "figma_ready", "label": "Figma / Designs Ready", "desc": "I already have finalized screens ready for development.", "icon": "CheckCircle2", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "custom_uiux", "label": "Need Custom UI/UX Design", "desc": "Bespoke responsive layouts crafted for your brand.", "icon": "Palette", "price": 280, "price_usd": 280, "price_inr": 12000},
    {"value": "brand_and_uiux", "label": "Need Brand Kit + UI/UX", "desc": "Logo, color/type system, plus complete website UI.", "icon": "Wand2", "price": 540, "price_usd": 540, "price_inr": 24000, "fullWidth": true}
  ]'::jsonb,
  '', '', TRUE, TRUE
),
(
  'design_vibe',
  7,
  'Which visual style best matches your brand?',
  'Pick a direction so our design team nails the mood immediately.',
  'cards',
  '[
    {"value": "Minimal & Clean", "label": "Minimal & Clean", "desc": "Crisp typography, airy whitespace, and focused clarity.", "icon": "Sparkles", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "Modern Editorial Dark", "label": "Modern Editorial Dark", "desc": "High-contrast dark surfaces with bold accent lighting.", "icon": "Moon", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "Liquid Glass", "label": "Liquid Glass", "desc": "Frosted translucent cards, soft gradients & pill buttons.", "icon": "Layers", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "Corporate Trust", "label": "Corporate Trust", "desc": "Structured grid engineered for enterprise credibility.", "icon": "Briefcase", "price": 0, "price_usd": 0, "price_inr": 0}
  ]'::jsonb,
  '', '', TRUE, TRUE
),
(
  'core_features',
  8,
  'Which web features & integrations do you need?',
  'Select all that apply — market-calibrated quotation estimate updates live.',
  'multi_chips',
  '[
    {"value": "Admin Dashboard", "label": "Admin Dashboard / CMS", "icon": "ShieldCheck", "cost": 490, "cost_usd": 490, "cost_inr": 22000},
    {"value": "Payment Gateway", "label": "Payment Gateway (Razorpay / Stripe)", "icon": "CreditCard", "cost": 290, "cost_usd": 290, "cost_inr": 12000},
    {"value": "User Auth & Roles", "label": "User Auth & Role Access", "icon": "KeyRound", "cost": 320, "cost_usd": 320, "cost_inr": 14000},
    {"value": "WhatsApp & Live Chat", "label": "WhatsApp & Live Chat", "icon": "MessageCircle", "cost": 140, "cost_usd": 140, "cost_inr": 6000},
    {"value": "Booking & Calendar", "label": "Booking & Calendar Engine", "icon": "Calendar", "cost": 550, "cost_usd": 550, "cost_inr": 24000},
    {"value": "AI Chatbot / Search", "label": "AI Chatbot / Smart Search", "icon": "Bot", "cost": 650, "cost_usd": 650, "cost_inr": 28000},
    {"value": "Blog / CMS Module", "label": "Blog / News Module", "icon": "FileText", "cost": 190, "cost_usd": 190, "cost_inr": 9000},
    {"value": "Multi-Language", "label": "Multi-Language Support (i18n)", "icon": "Globe", "cost": 290, "cost_usd": 290, "cost_inr": 12000},
    {"value": "Email / CRM Automation", "label": "Email / CRM Automation", "icon": "Mail", "cost": 240, "cost_usd": 240, "cost_inr": 10000},
    {"value": "Analytics & Pixel", "label": "Analytics, GA4 & Meta Pixel", "icon": "BarChart3", "cost": 140, "cost_usd": 140, "cost_inr": 6000},
    {"value": "Third-Party API Sync", "label": "API / Webhook Integration", "icon": "Code2", "cost": 380, "cost_usd": 380, "cost_inr": 16000},
    {"value": "SEO & Schema Pack", "label": "Technical SEO & Schema", "icon": "Search", "cost": 290, "cost_usd": 290, "cost_inr": 12000}
  ]'::jsonb,
  '', '', FALSE, TRUE
),
(
  'saas_architecture',
  9,
  'How should we architect your Web App / SaaS?',
  'Shown only for Custom Web App / SaaS builds.',
  'cards',
  '[
    {"value": "Single-Tenant MVP", "label": "Single-Tenant MVP", "desc": "Individual user accounts, dashboard & fast launch.", "icon": "User", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "Multi-Tenant Teams", "label": "Multi-Tenant Workspaces", "desc": "Organizations, team invites, RBAC & subscription billing.", "icon": "Building2", "price": 790, "price_usd": 790, "price_inr": 35000}
  ]'::jsonb,
  'project_type', 'web-app-saas', FALSE, TRUE
),
(
  'content_status',
  10,
  'Is your website text, photos & product data ready?',
  'Helps us plan timelines and SEO copywriting effort accurately.',
  'radio',
  '[
    {"value": "content_ready", "label": "Yes — Text & Images Are Ready", "desc": "I will share final copy, logos, and media.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "content_polish", "label": "Partial — Need Light Editing & Stock Assets", "desc": "I have rough notes; please polish & source imagery.", "price": 140, "price_usd": 140, "price_inr": 6000},
    {"value": "full_copywriting", "label": "Need Full SEO Copywriting & Visual Assets", "desc": "Conversion-ready copywriting & curated visuals for every page.", "price": 320, "price_usd": 320, "price_inr": 14000}
  ]'::jsonb,
  '', '', FALSE, TRUE
),
(
  'domain_hosting',
  11,
  'How are you handling domain, hosting & maintenance?',
  'Typical annual maintenance (AMC) is ~12–18% of initial build cost.',
  'radio',
  '[
    {"value": "client_owned", "label": "I Already Have Domain & Hosting", "desc": "We will deploy straight to your account with zero markup.", "price": 0, "price_usd": 0, "price_inr": 0},
    {"value": "setup_needed", "label": "Need Domain, SSL & Cloud Setup", "desc": "We configure DNS, SSL, email records & production hosting.", "price": 110, "price_usd": 110, "price_inr": 4500},
    {"value": "managed_amc", "label": "Setup + 1-Year Managed Maintenance (AMC)", "desc": "Hosting care, security patches, backups & priority updates.", "price": 540, "price_usd": 540, "price_inr": 24000}
  ]'::jsonb,
  '', '', FALSE, TRUE
),
(
  'budget_timeline',
  12,
  'What is your target budget & launch timeline?',
  'Slide to match your investment range — urgent launches (<14 days) may carry a rush fee.',
  'budget_timeline',
  '{
    "show_budget": true,
    "budget_label": "Target Budget Range",
    "minBudget": 350,
    "maxBudget": 10000,
    "stepBudget": 100,
    "defaultBudget": 1500,
    "minBudgetInr": 12000,
    "maxBudgetInr": 400000,
    "stepBudgetInr": 5000,
    "defaultBudgetInr": 55000,
    "show_timeline": true,
    "timeline_label": "Preferred Launch Timeline",
    "timeline_required": true,
    "timelines": ["Urgent (7–10 Days)", "2–3 Weeks", "4–6 Weeks", "2–3 Months", "Flexible"]
  }'::jsonb,
  '', '', TRUE, TRUE
),
(
  'reference_assets',
  13,
  'Share any logos, briefs, or reference websites',
  'Optional — upload PDFs, brand kits, screenshots, or drop an inspiration link.',
  'file_upload',
  '{
    "upload_enabled": true,
    "upload_required": false,
    "accepted": "PDF, PNG, JPG, SVG, FIG, or DOCX",
    "maxSizeMB": 10,
    "url_enabled": true,
    "url_required": false,
    "url_label": "Current website or inspiration link",
    "placeholder": "https://your-reference-site.com"
  }'::jsonb,
  '', '', FALSE, TRUE
),
(
  'contact_details',
  14,
  'Where should we send your formal quotation & Order ID?',
  'Your details appear cleanly on your official PDF quotation and GST/International invoice.',
  'contact_group',
  '{
    "fields": [
      {"key": "contact_name", "label": "Full Name", "type": "text", "placeholder": "Rohan Sharma", "enabled": true, "required": true, "locked": false},
      {"key": "contact_email", "label": "Verified Account Email", "type": "email", "placeholder": "you@company.com", "enabled": true, "required": true, "locked": true},
      {"key": "contact_phone", "label": "WhatsApp / Phone Number", "type": "phone", "placeholder": "+91 98765 43210", "enabled": true, "required": true, "locked": false},
      {"key": "company_name", "label": "Business / Brand Name", "type": "text", "placeholder": "e.g. Acme Studio Pvt. Ltd.", "enabled": true, "required": false, "locked": false},
      {"key": "client_location", "label": "City & Country (for GST / Invoice)", "type": "text", "placeholder": "e.g. Kolkata, India or London, UK", "enabled": true, "required": false, "locked": false},
      {"key": "project_notes", "label": "Key Requirements, Competitors & Special Notes", "type": "textarea", "placeholder": "List must-have pages, competitor links, payment/shipping needs, or launch deadlines...", "enabled": true, "required": false, "locked": false}
    ]
  }'::jsonb,
  '', '', TRUE, TRUE
)
ON CONFLICT (step_key) DO NOTHING;

-- 6.4 Starter Site Pages & Legal CMS
INSERT INTO public.site_pages (slug, title, seo_title, seo_description, content_json, content_markdown, is_published)
VALUES
(
  'home',
  'Home',
  'STACKYR Web — Stacking Intelligence',
  'Scope your website, e-commerce store, booking portal, or SaaS web app in under 2 minutes with transparent pricing and live milestone tracking.',
  '{
    "hero_badge": "Stacking Intelligence",
    "hero_title": "Build Modern Websites & Web Apps Without the Hassle",
    "hero_subtitle": "Scope your product through an intelligent 2-minute conversation, lock in transparent pricing, and track every build milestone in real time.",
    "hero_cta_primary": "Start Your Project",
    "hero_cta_secondary": "Explore Services",
    "chat_preview": {
      "title": "STACKYR Scope Assistant",
      "subtitle": "Instant estimate engine ready",
      "version": "v2.4",
      "assistant_prompt": "Hi! What would you like to build today?",
      "quick_prompts": [
        {"label": "Business Website", "prompt": "A conversion-focused business website with CMS."},
        {"label": "E-Commerce Store", "prompt": "An e-commerce store with custom checkout."},
        {"label": "Web App / SaaS", "prompt": "A SaaS web app with Stripe billing and an admin dashboard."}
      ]
    },
    "services_heading": "Engineered Digital Products",
    "services_subheading": "Transparent starting scopes built on modern, maintainable stacks.",
    "process_heading": "How Stacking Intelligence Works",
    "process_subheading": "From initial idea to production launch in four transparent stages.",
    "process_steps": [
      {"step": 1, "title": "Chat Your Requirements", "desc": "Answer guided questions about your product type, features, and aesthetic."},
      {"step": 2, "title": "Get Instant Estimate", "desc": "Receive a live scope breakdown, timeline, and locked-in quote."},
      {"step": 3, "title": "Design & Build", "desc": "Watch milestones progress in your live order tracker with weekly previews."},
      {"step": 4, "title": "Launch & Support", "desc": "Full code ownership, cloud deployment, and 30-day post-launch care."}
    ],
    "showcase_heading": "Selected Work & Blueprints",
    "showcase_subheading": "Crafted web interfaces shipping across SaaS, commerce, and portals.",
    "showcase_items": [
      {"title": "Meridian Pay Analytics", "subtitle": "Web App / SaaS • Delivered in 5 Weeks", "tag": "SaaS", "image": "/images/image_1.png", "colSpan": "md:col-span-7"},
      {"title": "Vespera Botanics", "subtitle": "E-Commerce Web Store • +42% Checkout Rate", "tag": "Commerce", "image": "/images/image_2.png", "colSpan": "md:col-span-5"},
      {"title": "Kova AI Workspace", "subtitle": "SaaS Web Platform • Realtime Dashboards", "tag": "Web App", "image": "/images/image_3.png", "colSpan": "md:col-span-5"},
      {"title": "Northstar Ventures", "subtitle": "Business Website • 99 Lighthouse Score", "tag": "Web", "image": "/images/image_4.png", "colSpan": "md:col-span-7"}
    ],
    "faq_heading": "Frequently Asked Questions",
    "faq_subheading": "Everything you need to know before starting your build.",
    "faqs": [
      {"q": "How accurate is the AI Order Studio estimate?", "a": "Our estimator is calibrated against 140+ shipped agency builds. Your live range reflects real engineering hours, and a senior architect confirms your fixed quote within 4 business hours."},
      {"q": "Do I own 100% of the source code and Figma files?", "a": "Yes. On final delivery, the Git repository, Figma design system, and cloud infrastructure transfer completely to your team with zero lock-in."},
      {"q": "How do I track progress after placing an order?", "a": "You receive a unique Order ID (such as STK-2026-104) immediately upon submission. Enter it on our Order Tracker page anytime to inspect milestone timestamps and staging links."}
    ],
    "cta_banner": {
      "title": "Ready to Stack Your Next Digital Product?",
      "subtitle": "Launch our conversational AI assistant to scope your website, e-commerce store, or web app in under two minutes.",
      "button_text": "Launch AI Requirement Assistant"
    }
  }'::jsonb,
  '',
  TRUE
),
(
  'about',
  'About STACKYR Web',
  'About Us — STACKYR Web',
  'Learn how STACKYR Web combines senior product engineering with conversational scoping to ship faster.',
  '{
    "badge": "About Our Studio",
    "headline": "Engineering Digital Products With Zero Agency Friction",
    "subheadline": "We replaced opaque 3-week discovery calls with guided product scoping, transparent pricing, and real-time build visibility.",
    "stats": [
      {"label": "Products Shipped", "value": "140+"},
      {"label": "Avg. Quote Turnaround", "value": "< 4 hrs"},
      {"label": "Client Retention", "value": "94%"},
      {"label": "Code Ownership", "value": "100%"}
    ]
  }'::jsonb,
  E'## Our Philosophy\n\nGreat software should not require weeks of sales calls just to understand scope and budget. At **STACKYR Web**, every engagement starts inside our interactive AI Order Studio, pairing instant scope calibration with senior engineering review.\n\n## How We Build\n\n- **Modern Foundations**: React, Next.js, Tailwind CSS, Supabase, PostgreSQL, and scalable cloud & edge architectures.\n- **Weekly Staging Previews**: Every milestone is visible in your live Order Tracker so you never wonder where your build stands.\n- **Full Ownership**: Upon completion, 100% of repositories, design tokens, and cloud configurations transfer directly to you.\n\n## Our Team\n\nFounded by product architects and full-stack engineers, we work as an embedded build squad for ambitious founders, startups, and modern enterprises.',
  TRUE
),
(
  'contact',
  'Contact Us',
  'Contact — STACKYR Web',
  'Get in touch with STACKYR Web for custom product engineering, quotes, or partnership inquiries.',
  '{
    "badge": "Get In Touch",
    "headline": "Let’s Talk About Your Next Build",
    "subheadline": "Have a custom requirement, timeline question, or enterprise partnership? Send us a direct message and a lead architect will reply shortly."
  }'::jsonb,
  E'Prefer instant scoping? Launch our **AI Order Studio** anytime to get a live estimate in under 2 minutes, or send us a message using the form alongside our direct channels.',
  TRUE
),
(
  'privacy-policy',
  'Privacy Policy',
  'Privacy Policy — STACKYR Web',
  'How STACKYR Web collects, protects, and processes client information and project briefs.',
  '{}'::jsonb,
  E'## 1. Information We Collect\n\nWhen you submit a project brief, contact inquiry, or create a client account on STACKYR Web, we collect only the information necessary to scope, build, and deliver your digital product—such as your name, email address, phone/WhatsApp number, project requirements, and uploaded reference files.\n\n## 2. How We Use Your Data\n\n- Generating accurate project estimates and formal quotes.\n- Sending transactional order confirmations and milestone status updates.\n- Authenticating your client dashboard via Google OAuth or passwordless Email OTP.\n- Providing ongoing engineering and launch support.\n\n## 3. Data Storage & Security\n\nAll project records, files, and authentication sessions are secured using Supabase PostgreSQL with strict Row Level Security (RLS). Reference attachments are stored in private access-controlled buckets accessible only to authorized project architects.\n\n## 4. Third-Party Services\n\nWe use trusted infrastructure providers (such as Supabase for database/auth and Resend for transactional email delivery) solely to operate the platform. We never sell or rent your data to third parties.\n\n## 5. Your Rights\n\nYou may request access to, correction of, or deletion of your personal data and uploaded assets at any time by contacting us via our Contact page.',
  TRUE
),
(
  'terms',
  'Terms & Conditions',
  'Terms & Conditions — STACKYR Web',
  'Terms of service governing project scoping, quotes, intellectual property, and delivery at STACKYR Web.',
  '{}'::jsonb,
  E'## 1. Project Scoping & Quotes\n\nEstimates generated inside the AI Order Studio provide a calibrated baseline range based on selected deliverables. A confirmed fixed-price quote and milestone schedule are issued by a senior STACKYR Web architect upon reviewing your brief.\n\n## 2. Intellectual Property & Ownership\n\nUpon full payment of agreed project milestones, clients receive 100% ownership of custom source code, design systems, and deliverables created specifically for their project.\n\n## 3. Client Responsibilities\n\nClients agree to provide timely feedback, brand assets, and third-party account credentials required to meet target launch windows.\n\n## 4. Confidentiality\n\nAll briefs, uploaded documents, proprietary workflows, and business concepts submitted through STACKYR Web are treated as strictly confidential.\n\n## 5. Revisions & Post-Launch Support\n\nEach package includes structured milestone reviews and post-launch technical support as detailed in your confirmed project proposal.',
  TRUE
),
(
  'refund-policy',
  'Refund Policy',
  'Refund Policy — STACKYR Web',
  'Clear milestone-based cancellation and refund terms for STACKYR Web projects.',
  '{}'::jsonb,
  E'## 1. Initial Brief & Scoping\n\nSubmitting a project brief and receiving a quote inside the AI Order Studio is 100% free with zero obligation.\n\n## 2. Deposit & Milestone Cancellation\n\nIf you cancel a confirmed build before sprint kickoff work begins, any unallocated kickoff deposit is eligible for a full refund minus payment processing fees.\n\n## 3. In-Progress Sprints\n\nOnce design or engineering milestones are underway, refunds are prorated fairly based on completed deliverables and logged engineering hours. All completed work up to the cancellation date is handed over cleanly.\n\n## 4. Requesting a Review\n\nTo request a cancellation or billing review, reach out via your Order Tracker email thread or our Contact page with your Order ID.',
  TRUE
),
(
  'cookies',
  'Cookie Policy',
  'Cookie Policy — STACKYR Web',
  'How STACKYR Web uses essential cookies and local storage for authentication and draft saving.',
  '{}'::jsonb,
  E'## 1. What We Store\n\nSTACKYR Web uses minimal essential browser storage and cookies strictly required for platform functionality.\n\n## 2. Essential Storage Categories\n\n- **Authentication Session**: Keeps you securely signed in when using Google OAuth or Email OTP on `/my-orders` and `/admin`.\n- **Order Draft Auto-Save**: Uses `localStorage` so your progress inside the AI Order Studio is preserved if you refresh or return later.\n- **Theme Preference**: Remembers your Light or Dark Liquid Glass display preference.\n\n## 3. Managing Preferences\n\nYou can clear cookies and local storage anytime via your browser settings.',
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

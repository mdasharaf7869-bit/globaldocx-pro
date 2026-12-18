/*
# GlobalDocx Pro — settings, prices, notices and exchange rates

1. New Tables
- `site_settings` — single-row (id='global') key-value style store for the whole site:
  paypal_client_id (text), paypal_me_link (text), ticker (jsonb), country_notes (jsonb),
  verified_as_of (jsonb), support_email (text), business_name (text), updated_at (timestamptz).
- `template_prices` — one row per template: template_id (text PK), title (text),
  base_price_usd (numeric), is_free (boolean), updated_by (uuid), updated_at (timestamptz).
- `notices` — Gulf Hub / ticker notices: id (uuid), text, tag, position (int), created_at.
  (Ticker lives in site_settings for editing simplicity; notices is the live public board feed.)
- `exchange_rates` — cached currency rates: currency (text PK), rate_per_usd (numeric),
  fetched_at (timestamptz, defaults to now).

2. Security
- RLS enabled on all four tables.
- Public READ: anon + authenticated can SELECT on all four (prices/notices are public).
- Admin-only WRITE: INSERT/UPDATE/DELETE on site_settings, template_prices, notices only
  for authenticated users whose auth.users email matches the ADMIN_EMAILS table value
  (an `admin_emails` allowlist table seeded by the operator; also accepts
  `app_metadata.role = 'admin'`).
- Column-restricted UPDATE on template_prices (only price/is_free/title columns).
- Grants: SELECT for anon+authenticated; full CRUD grants for authenticated on the three
  writable tables; service_role gets full access for server-side jobs.

3. Notes
- The `admin_emails` table itself: anyone can read it is NOT allowed — it is locked with no
  public policy; only service_role / the dashboard touches it. The policy check uses
  EXISTS (SELECT 1 FROM admin_emails ...) inside a SECURITY DEFINER helper function
  `is_admin()` with a locked search_path, so RLS on admin_emails does not block evaluation.
- Seed data: base USD prices for all 76 templates are inserted by the app the first time an
  admin saves; the site reads base prices from the static catalog when a template has no row.
*/

-- ---------------------------------------------------------------- admin allowlist
CREATE TABLE IF NOT EXISTS admin_emails (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_emails
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

-- ---------------------------------------------------------------- site settings
CREATE TABLE IF NOT EXISTS site_settings (
  id text PRIMARY KEY DEFAULT 'global' CHECK (id = 'global'),
  paypal_client_id text NOT NULL DEFAULT '',
  paypal_me_link text NOT NULL DEFAULT '',
  ticker jsonb NOT NULL DEFAULT '[]'::jsonb,
  country_notes jsonb NOT NULL DEFAULT '{}'::jsonb,
  verified_as_of jsonb NOT NULL DEFAULT '{}'::jsonb,
  support_email text NOT NULL DEFAULT '',
  business_name text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- template prices
CREATE TABLE IF NOT EXISTS template_prices (
  template_id text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  base_price_usd numeric(6,2) NOT NULL DEFAULT 0 CHECK (base_price_usd >= 0 AND base_price_usd <= 999),
  is_free boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- notices
CREATE TABLE IF NOT EXISTS notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL CHECK (length(trim(text)) > 0),
  tag text NOT NULL DEFAULT 'general' CHECK (tag IN ('general','gulf','oil','tax','visa')),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- exchange rates cache
CREATE TABLE IF NOT EXISTS exchange_rates (
  currency text PRIMARY KEY,
  rate_per_usd numeric(18,8) NOT NULL CHECK (rate_per_usd > 0),
  fetched_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- RLS
ALTER TABLE admin_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settings_public_read" ON site_settings;
CREATE POLICY "settings_public_read" ON site_settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_admin_write" ON site_settings;
CREATE POLICY "settings_admin_write" ON site_settings FOR UPDATE
TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "settings_admin_insert" ON site_settings;
CREATE POLICY "settings_admin_insert" ON site_settings FOR INSERT
TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "prices_public_read" ON template_prices;
CREATE POLICY "prices_public_read" ON template_prices FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "prices_admin_update" ON template_prices;
CREATE POLICY "prices_admin_update" ON template_prices FOR UPDATE
TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "prices_admin_insert" ON template_prices;
CREATE POLICY "prices_admin_insert" ON template_prices FOR INSERT
TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "prices_admin_delete" ON template_prices;
CREATE POLICY "prices_admin_delete" ON template_prices FOR DELETE
TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "notices_public_read" ON notices;
CREATE POLICY "notices_public_read" ON notices FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "notices_admin_insert" ON notices;
CREATE POLICY "notices_admin_insert" ON notices FOR INSERT
TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "notices_admin_update" ON notices;
CREATE POLICY "notices_admin_update" ON notices FOR UPDATE
TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "notices_admin_delete" ON notices;
CREATE POLICY "notices_admin_delete" ON notices FOR DELETE
TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "rates_public_read" ON exchange_rates;
CREATE POLICY "rates_public_read" ON exchange_rates FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "rates_service_write" ON exchange_rates;
CREATE POLICY "rates_service_write" ON exchange_rates FOR ALL
TO service_role USING (true) WITH CHECK (true);

-- ---------------------------------------------------------------- grants
GRANT SELECT ON site_settings, template_prices, notices, exchange_rates TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON site_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notices TO authenticated;
GRANT UPDATE (title, base_price_usd, is_free), INSERT (template_id, title, base_price_usd, is_free), SELECT, DELETE ON template_prices TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON admin_emails, site_settings, template_prices, notices, exchange_rates TO service_role;

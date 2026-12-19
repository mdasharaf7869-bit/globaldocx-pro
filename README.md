# GlobalDocx Pro  (v2: Supabase admin, live rates, installable app)

International document generator: 76 templates, 50 countries, live preview, instant PDF, PayPal checkout.
Vite + React + TypeScript + Tailwind. Works on desktop, mobile browsers and as an installable app (PWA).

**What is new in v2**

| Area | Change |
|---|---|
| Admin security | The browser PIN (`1234`) is gone. Admin = real **Supabase email + password** login. Anyone who is not an admin is rejected by the **database itself** (Row-Level Security), so DevTools cannot help. |
| Prices and settings | Template prices, PayPal details, notices (ticker + Gulf board), country notes, "Rules verified as of" dates and currency overrides live in **Supabase tables**. Visitors can only read. Admin edits go live worldwide in seconds, with no export/import or redeploy. |
| Currency | Prices convert from USD using live rates from `open.er-api.com` (no API key), cached 12 hours in `localStorage`, with built-in fallback rates. |
| Mobile app | Full PWA: `manifest.json`, offline service worker, icons, iOS splash screens, **Install App** button and banner (Android prompt; iOS "Share > Add to Home Screen" help). |
| Mobile layout | Checked at 320, 375 and 480 px: no horizontal scroll, 44 px touch targets, 16 px form text. |

---

## 1. Create the free Supabase project (10 minutes)

1. Go to <https://supabase.com> > **Start your project** > sign up (the free plan is enough).
2. **New project**: choose a name, a strong database password (save it), the region closest to your customers > **Create**. Wait about 2 minutes.
3. Open **SQL Editor > New query**, paste the **whole script from section 5 below** (also saved as `supabase/setup.sql`) and press **Run**. It creates the tables, security rules, realtime and the starting data for all 76 templates.
4. Create your admin user: **Authentication > Users > Add user > Create new user**. Enter your email and a strong password, tick **Auto Confirm User**, then **Create user**.
5. Make that user an administrator. In the SQL Editor run (use your own email):
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```
6. Lock the front door: **Authentication > Sign In / Providers** (or *Providers > Email*) and switch **off** "Allow new users to sign up". Even if someone did sign up, the database would not treat them as an admin, but there is no reason to leave it open.
7. Copy two values from **Project Settings > API**:
   * **Project URL** (`https://xxxx.supabase.co`) > `VITE_SUPABASE_URL`
   * **anon / publishable key** > `VITE_SUPABASE_ANON_KEY`

   The anon key is *meant* to be public. **Never** use the `service_role` / secret key in this project (the app refuses to start Supabase if it detects one).

> If you already created your own test pricing table (for example Basic/Pro plans), it is not used. GlobalDocx Pro prices each template in `template_prices`. You can delete the old table.

## 2. Run locally (optional)

```bash
npm install
cp .env.example .env        # then paste the two Supabase values
npm run dev                 # http://localhost:5173
```

Without the two variables the site still works (built-in prices, no admin panel); the Admin button explains what is missing.

## 3. Deploy on Vercel (free)

1. Create a GitHub repository and push this folder (`.env` is git-ignored).
2. <https://vercel.com> > **Add New > Project** > import the repository. Framework is detected as **Vite**.
3. Before pressing Deploy open **Environment Variables** and add:
   * `VITE_SUPABASE_URL` = your Project URL
   * `VITE_SUPABASE_ANON_KEY` = your anon key
4. **Deploy**. Your site is live over HTTPS (required for installing the app).
5. Open `https://your-site.vercel.app/#/admin` (or footer > **Admin**), sign in, then:
   * **PayPal**: paste your **Live** Client ID and/or PayPal.me link (the defaults in `src/config/paypal.ts` are only a first-run fallback).
   * **Notices**: write Gulf visa / rule updates, shown in the top ticker and the Gulf Hub board.
   * **Country notes**, **Pricing**, **Currency** (optional manual rate), **Branding**.
   * Press **Save & publish**. Every visitor, on the website and in the installed app, sees it live (realtime push, plus refresh on focus and every 5 minutes).

Changing environment variables on Vercel needs a **redeploy** (Deployments > ... > Redeploy).

## 4. Installable mobile app (PWA)

* **Android / Chrome / Edge / desktop Chrome**: an **Install App** button appears in the header and a small banner after a few seconds. One tap installs it.
* **iPhone / iPad (Safari)**: the button shows *Share > Add to Home Screen > Add*.
* Offline: the app shell and documents you were editing open without internet (drafts are stored in the browser). Prices, notices and PayPal need a connection; the last known copy is shown offline.
* Files: `public/manifest.json`, `public/sw.js`, `public/icons/`, `public/splash/` (iOS launch screens), meta tags in `index.html`.

### Wrap it as an Android app (Capacitor, optional)

`capacitor.config.json` is already in the project (`appId: com.globaldocx.pro`, `webDir: dist`). Requirements: Node 18+, Android Studio.

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android      # Android Studio: Build > Generate Signed Bundle / APK
```

For each release: `npm run build && npx cap sync android`. Change `appId` / `appName` in `capacitor.config.json` before your first Play Store upload (the ID cannot change later).
Known limits inside a native WebView: (1) PDF "Download" uses a browser file download, so add `@capacitor/filesystem` + `@capacitor/share` to save/share the PDF; (2) PayPal Smart Buttons open a pop-up that some WebViews block, so for the app prefer the PayPal.me fallback or open checkout in the system browser (`@capacitor/browser`). Test both before publishing.

## 5. Complete SQL setup script

Run once in Supabase > SQL Editor. Safe to re-run. (Also in `supabase/setup.sql`; regenerate with `npm run gen-sql` after adding templates.)

```sql
-- ============================================================================
--  GlobalDocx Pro - Supabase setup  (run ONCE in Supabase > SQL Editor > New query)
--  Safe to re-run: every statement is idempotent.
-- ============================================================================

-- 1) Tables ------------------------------------------------------------------
create table if not exists public.site_settings (
  key         text primary key check (key in ('paypal','branding','ticker','country_notes','verified_as_of','currency_overrides')),
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists public.template_prices (
  template_id text primary key check (char_length(template_id) between 1 and 80),
  price_usd   numeric(6,2) not null default 0 check (price_usd >= 0 and price_usd <= 999),
  is_free     boolean not null default false,
  updated_at  timestamptz not null default now()
);

-- who is an administrator (filled in step 4 below; never readable through the API)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- 2) Helpers -----------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists trg_site_settings_touch on public.site_settings;
create trigger trg_site_settings_touch before update on public.site_settings for each row execute function public.touch_updated_at();
drop trigger if exists trg_template_prices_touch on public.template_prices;
create trigger trg_template_prices_touch before update on public.template_prices for each row execute function public.touch_updated_at();

-- 3) Row-Level Security: everyone can READ, only admins can WRITE ------------
alter table public.site_settings   enable row level security;
alter table public.template_prices enable row level security;
alter table public.admin_users     enable row level security;   -- no policies = invisible to the API

revoke all on public.site_settings, public.template_prices, public.admin_users from anon, authenticated;
grant select on public.site_settings, public.template_prices to anon, authenticated;
grant insert, update, delete on public.site_settings, public.template_prices to authenticated;

drop policy if exists "site_settings public read"   on public.site_settings;
drop policy if exists "site_settings admin insert"  on public.site_settings;
drop policy if exists "site_settings admin update"  on public.site_settings;
drop policy if exists "site_settings admin delete"  on public.site_settings;
create policy "site_settings public read"  on public.site_settings for select to anon, authenticated using (true);
create policy "site_settings admin insert" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "site_settings admin update" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "site_settings admin delete" on public.site_settings for delete to authenticated using (public.is_admin());

drop policy if exists "template_prices public read"  on public.template_prices;
drop policy if exists "template_prices admin insert" on public.template_prices;
drop policy if exists "template_prices admin update" on public.template_prices;
drop policy if exists "template_prices admin delete" on public.template_prices;
create policy "template_prices public read"  on public.template_prices for select to anon, authenticated using (true);
create policy "template_prices admin insert" on public.template_prices for insert to authenticated with check (public.is_admin());
create policy "template_prices admin update" on public.template_prices for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "template_prices admin delete" on public.template_prices for delete to authenticated using (public.is_admin());

-- 4) Live updates (realtime) -------------------------------------------------
do $$ begin
  begin alter publication supabase_realtime add table public.site_settings;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.template_prices; exception when duplicate_object then null; end;
end $$;

-- 5) Seed data (only inserts rows that do not exist yet) ----------------------
insert into public.site_settings (key, value) values
  ('paypal',             '{"clientId":"","meLink":""}'::jsonb),
  ('branding',           '{"businessName":"","supportEmail":""}'::jsonb),
  ('ticker',             '{"items":[{"id":"t1","tag":"general","text":"Draft, preview and download documents for 50 countries — always have important agreements reviewed by a qualified local lawyer before signing."},{"id":"t2","tag":"gulf","text":"Gulf: residence-visa, labour and tenancy rules change often — confirm current requirements with the official immigration or labour authority before filing."},{"id":"t3","tag":"gulf","text":"Gulf: tenancy contracts are registered through official systems (Ejari in Dubai, Tawtheeq in Abu Dhabi, EJAR in Saudi Arabia) — keep your registration certificate."},{"id":"t4","tag":"oil","text":"Oil & Gas: confirm HSE, local-content and transport-permit requirements with the operator and the regulator before mobilization."},{"id":"t5","tag":"tax","text":"Stamp duty and notarization rules differ by country and state — see the “Legal notes” panel for your selected country."}]}'::jsonb),
  ('country_notes',      '{}'::jsonb),
  ('verified_as_of',     '{}'::jsonb),
  ('currency_overrides', '{}'::jsonb)
on conflict (key) do nothing;

insert into public.template_prices (template_id, price_usd, is_free) values
  ('hr-offer-letter', 3.00, false),
  ('hr-joining-letter', 3.00, false),
  ('hr-employment-contract', 6.00, false),
  ('hr-contract-extension', 2.00, false),
  ('hr-nda', 5.00, false),
  ('hr-sla', 6.00, false),
  ('hr-experience-relieving', 2.00, false),
  ('hr-warning-notice', 3.00, false),
  ('hr-contractor-agreement', 5.00, false),
  ('hr-non-compete', 5.00, false),
  ('oil-rotational-contract', 8.00, false),
  ('oil-hse-undertaking', 5.00, false),
  ('oil-crude-offtake', 9.00, false),
  ('oil-equipment-lease', 7.00, false),
  ('oil-drilling-subcontract', 8.00, false),
  ('oil-transport-noc', 4.00, false),
  ('prop-residential-lease', 6.00, false),
  ('prop-commercial-lease', 8.00, false),
  ('prop-sale-agreement', 8.00, false),
  ('prop-plot-purchase', 7.00, false),
  ('prop-poa', 5.00, false),
  ('prop-roommate', 3.00, false),
  ('prop-handover', 2.00, false),
  ('prop-eviction-notice', 3.00, false),
  ('prop-general-affidavit', 2.00, false),
  ('fam-divorce-mutual', 9.00, false),
  ('fam-custody-alimony', 9.00, false),
  ('fam-prenup', 8.00, false),
  ('fam-marriage-registration-affidavit', 3.00, false),
  ('fam-adoption-consent', 5.00, false),
  ('fam-single-status', 3.00, false),
  ('fam-name-change-marriage', 3.00, false),
  ('bank-personal-loan', 7.00, false),
  ('bank-home-loan-undertaking', 3.00, false),
  ('bank-card-dispute', 2.00, false),
  ('bank-foreclosure-noc', 2.00, false),
  ('bank-promissory-note', 4.00, false),
  ('bank-debt-settlement', 6.00, false),
  ('bank-account-closure-kyc', 2.00, false),
  ('bank-payment-demand-notice', 5.00, false),
  ('school-sick-leave', 0.00, true),
  ('school-tc-character', 0.00, true),
  ('school-bonafide', 0.00, true),
  ('school-fee-concession', 1.00, false),
  ('school-internship', 0.00, true),
  ('school-internship-completion', 2.00, false),
  ('school-parent-consent', 0.00, true),
  ('school-anti-ragging', 2.00, false),
  ('inv-angel-funding', 9.00, false),
  ('inv-share-transfer', 8.00, false),
  ('inv-partnership-deed', 7.00, false),
  ('inv-demat-nominee-claim', 4.00, false),
  ('inv-advisor-mandate', 8.00, false),
  ('inv-joint-venture', 9.00, false),
  ('imm-sponsorship-invitation', 3.00, false),
  ('imm-employer-noc', 3.00, false),
  ('imm-support-affidavit', 4.00, false),
  ('imm-work-permit-extension', 3.00, false),
  ('imm-expat-contract', 7.00, false),
  ('imm-police-clearance', 2.00, false),
  ('gulf-employer-noc', 3.00, false),
  ('gulf-business-moa', 7.00, false),
  ('gulf-ejari-tenancy', 6.00, false),
  ('gulf-poa', 5.00, false),
  ('gulf-remittance-declaration', 4.00, false),
  ('gulf-eosb-resignation', 4.00, false),
  ('love-marriage-proposal', 0.00, true),
  ('love-first-confession', 0.00, true),
  ('love-anniversary', 0.00, true),
  ('love-apology', 0.00, true),
  ('love-long-distance', 0.00, true),
  ('love-wedding-vows', 1.00, false),
  ('love-save-the-date', 2.00, false),
  ('love-cohabitation', 4.00, false),
  ('love-visa-relationship-statement', 3.00, false),
  ('love-pet-custody', 2.00, false)
on conflict (template_id) do nothing;

-- 6) MAKE YOURSELF ADMIN -----------------------------------------------------
-- First create the user: Authentication > Users > Add user > Create new user
-- (tick "Auto Confirm User"). Then replace the email below with the same address and run:
--
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
```

## 6. How the security works

* **Tables**: `site_settings`, `template_prices` (public read) and `admin_users` (invisible to the API).
* **RLS**: `select` is allowed for everyone; `insert / update / delete` pass only when `public.is_admin()` is true, i.e. the signed-in user's id is in `admin_users`. A normal visitor, a modified browser, or a request made with only the anon key is refused by Postgres.
* **Nothing secret in the code**: no PIN, no passwords. The admin password is checked by Supabase Auth. The old v1 PIN and local admin edits are deleted from visitors' browsers automatically.
* **Cached copy**: the browser keeps the last settings it received only so the app can show something offline. It is overwritten at every successful sync and never trusted for writes.
* **Optional hardening in Supabase**: Authentication > Policies: enable leaked-password protection and a long password; enable MFA for the admin account if your plan allows.

### Honest limits

* Database prices cannot be changed by visitors, but the **PayPal amount and the "unlocked" flag are decided in the browser**. A determined technical user could still unlock a PDF or pay less. For strict enforcement add a small server function (for example a Supabase Edge Function) that creates PayPal orders and verifies capture before releasing a download. Ask for this as the next upgrade if selling at volume.
* Copy protection on the unpaid preview is a deterrent only.
* Live exchange rates are market reference rates; PayPal applies its own rate when the customer pays. Currencies PayPal cannot charge are billed in USD.
* GlobalDocx Pro is document-automation software, **not a law firm**. Have the templates reviewed by lawyers in your target countries and set the "Rules verified as of" date only after checking the rules.

## 7. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | local dev server |
| `npm run build` | type-check + production build into `dist/` |
| `npm run validate` | checks every template and country |
| `npm run qa` | renders 76 x 50 documents and flags text problems |
| `npm run gen-sql` | rewrites `supabase/setup.sql` from the template catalogue |

## 8. Project structure

```
src/
  config/      paypal.ts (first-run PayPal defaults), brand.ts
  data/        countries.ts (50 countries, fallback rates), categories.ts, templates/*.ts
  lib/         supabase.ts (lazy client), remote.ts (load/save/auth), rates.ts (live FX),
               install.ts (PWA install), engine, pricing, pdf, paypal, search, settings
  components/  header, country picker, studio, checkout, AdminModal (login + dashboard), InstallApp, ...
public/        manifest.json, sw.js, icons/, splash/, logo, fonts, globaldocx-updates.json (optional static fallback)
supabase/      setup.sql
scripts/       validate-data.ts, qa-render.ts, gen-sql.ts
```

Templates are plain TypeScript in `src/data/templates/`. Use `{{fieldKey}}` for form values and the country tokens
`{{country}} {{currency}} {{symbol}} {{law}} {{court}} {{stamp}} {{privacy}} {{affidavit}} {{lease}} {{lawyer}} {{notary}} {{today}}`. Run `npm run validate` after editing.

Flag artwork: Twemoji Country Flags (CC-BY 4.0, license in `public/fonts/`). Fonts: Inter and Source Serif 4 (SIL OFL).

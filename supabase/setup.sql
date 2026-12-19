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

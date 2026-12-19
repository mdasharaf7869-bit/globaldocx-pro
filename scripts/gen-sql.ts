/* npm run gen-sql — writes supabase/setup.sql (schema + RLS + seed data from the template catalogue). */
import { writeFileSync, mkdirSync } from 'node:fs';
import { ALL_TEMPLATES } from '../src/data';
import { DEFAULT_TICKER } from '../src/lib/settings';

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const prices = ALL_TEMPLATES.map((t) => `  (${q(t.id)}, ${t.priceUSD.toFixed(2)}, ${t.priceUSD <= 0 ? 'true' : 'false'})`).join(',\n');
const ticker = JSON.stringify({ items: DEFAULT_TICKER });

const sql = `-- ============================================================================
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
  ('ticker',             ${q(ticker)}::jsonb),
  ('country_notes',      '{}'::jsonb),
  ('verified_as_of',     '{}'::jsonb),
  ('currency_overrides', '{}'::jsonb)
on conflict (key) do nothing;

insert into public.template_prices (template_id, price_usd, is_free) values
${prices}
on conflict (template_id) do nothing;

-- 6) MAKE YOURSELF ADMIN -----------------------------------------------------
-- First create the user: Authentication > Users > Add user > Create new user
-- (tick "Auto Confirm User"). Then replace the email below with the same address and run:
--
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
`;
mkdirSync('supabase', { recursive: true });
writeFileSync('supabase/setup.sql', sql);
console.log(`supabase/setup.sql written (${ALL_TEMPLATES.length} template prices).`);

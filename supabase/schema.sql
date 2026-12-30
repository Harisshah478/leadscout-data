create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  org_id text,
  status text not null default 'Active' check (status in ('Active', 'Locked', 'Suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists status text not null default 'Active';

-- True when the caller may use the workspace: the account is active and, if it
-- has a verified authenticator, this session has passed two-factor (aal2).
-- plpgsql because the referenced tables are created later in this file.
create or replace function public.session_ok()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from public.profiles where id = auth.uid() and status = 'Active'
  ) and (
    coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors
       where user_id = auth.uid() and status::text = 'verified'
    )
  );
end;
$$;

create or replace function public.session_require()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.session_ok() then
    raise exception 'Two-factor authentication or an active account is required'
      using errcode = '42501';
  end if;
end;
$$;

-- Platform admin with a valid session. Honours the "require 2FA for staff" flag,
-- so row policies and RPCs enforce the same rule.
create or replace function public.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) and public.session_ok() and (
    coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from public.flags where key = 'requireMfaStaff' and "on"
    )
  );
end;
$$;

create table if not exists public.companies (
  id text primary key,
  name text,
  domain text,
  industry text,
  size text,
  city text,
  country text,
  cc text,
  revenue text,
  founded integer,
  tech text[] not null default '{}',
  hiring boolean not null default false,
  funding text,
  verified_days integer not null default 0,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.people (
  id text primary key,
  name text,
  first text,
  title text,
  seniority text,
  dept text,
  company text,
  company_id text,
  domain text,
  industry text,
  size text,
  city text,
  country text,
  cc text,
  email text,
  phone text,
  has_phone boolean not null default false,
  has_whatsapp boolean not null default false,
  linkedin text,
  email_status text not null default 'likely',
  confidence integer not null default 0,
  verified_days integer not null default 0,
  source text,
  changed_job boolean not null default false,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orgs (
  id text primary key,
  owner_id uuid references auth.users(id) on delete set null,
  name text,
  owner text,
  plan text,
  seats integer,
  mrr numeric,
  credits integer,
  used30 integer,
  country text,
  cc text,
  signup bigint,
  status text check (status in ('Active', 'Past due', 'Suspended')),
  health integer,
  pay text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id text primary key,
  org_id text,
  owner_id uuid references auth.users(id) on delete set null,
  name text,
  email text,
  role text,
  cap bigint,
  used integer,
  last bigint,
  status text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id text primary key,
  name text,
  email text,
  org text,
  org_id text,
  role text,
  last bigint,
  mfa boolean not null default false,
  status text check (status in ('Active', 'Locked', 'Suspended')),
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  org text,
  org_id text,
  owner_id uuid references auth.users(id) on delete set null,
  kind text,
  amount numeric,
  method text,
  status text check (status in ('Paid', 'Failed', 'Refunded', 'Pending')),
  ts bigint,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fulfilment_requests (
  id text primary key,
  owner_id uuid references auth.users(id) on delete set null,
  org text,
  what text,
  count integer,
  due integer,
  status text,
  owner text,
  progress integer,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id text primary key,
  owner_id uuid references auth.users(id) on delete set null,
  org text,
  subject text,
  pri text check (pri in ('Low', 'Medium', 'High', 'Urgent')),
  status text check (status in ('Open', 'Pending', 'Solved')),
  age integer,
  tag text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.privacy_requests (
  id text primary key,
  type text,
  who text,
  email text,
  received bigint,
  due bigint,
  status text check (status in ('New', 'In progress', 'Done')),
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_sources (
  id text primary key,
  name text,
  records integer,
  fresh integer,
  accuracy integer,
  status text check (status in ('Healthy', 'Stale', 'Degraded')),
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.suppressions (
  id bigint generated always as identity primary key,
  email text,
  phone text,
  name text,
  reason text,
  request_id text,
  created_at timestamptz not null default now()
);
create index if not exists suppressions_email_idx on public.suppressions (lower(email));

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  who text,
  what text,
  when_at text,
  icon text,
  owner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id text primary key,
  name text,
  price_pkr integer,
  price_usd integer,
  credits integer,
  is_live boolean not null default true,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coupons (
  code text primary key,
  off integer,
  uses integer,
  "limit" integer,
  ends text,
  "on" boolean not null default true,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.flags (
  key text primary key,
  "on" boolean not null default false,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lists (
  id text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  name text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.list_items (
  id text primary key,
  list_id text not null references public.lists(id) on delete cascade,
  person_id text,
  company_id text,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.unlocks (
  id text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  person_id text,
  company_id text,
  at bigint,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_searches (
  id text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  name text,
  q text,
  alerts boolean not null default true,
  new_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exports (
  id text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  name text,
  rows integer not null default 0,
  fmt text,
  ts bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.saved_searches add column if not exists updated_at timestamptz not null default now();
alter table public.exports add column if not exists updated_at timestamptz not null default now();

alter table public.people drop constraint if exists people_company_id_fkey;
alter table public.people
  add constraint people_company_id_fkey
  foreign key (company_id) references public.companies(id) not valid;

alter table public.fulfilment_requests add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.tickets add column if not exists owner_id uuid references auth.users(id) on delete set null;

drop index if exists public.people_email_idx;
create index if not exists people_email_lower_idx on public.people (lower(email));
drop index if exists public.people_domain_idx;
drop index if exists public.people_country_industry_idx;
drop index if exists public.people_extra_idx;
drop index if exists public.companies_domain_idx;
drop index if exists public.companies_country_industry_idx;
drop index if exists public.companies_extra_idx;

create index if not exists people_company_id_idx on public.people (company_id);
-- Covers the default "best fit" order and lets the API return the first page
-- without sorting the whole table.
create index if not exists people_quality_idx
  on public.people (confidence desc, verified_days asc, id);
create index if not exists people_name_idx on public.people (name);
create index if not exists people_city_idx on public.people (city);
create index if not exists people_country_idx on public.people (country);
create index if not exists people_dept_idx on public.people (dept);
create index if not exists people_seniority_idx on public.people (seniority);
create index if not exists people_changed_job_idx
  on public.people (confidence desc, id) where changed_job;
create index if not exists people_has_phone_idx
  on public.people (confidence desc, id) where has_phone;
create index if not exists people_has_whatsapp_idx
  on public.people (confidence desc, id) where has_whatsapp;
create index if not exists people_verified_email_idx
  on public.people (confidence desc, id) where email_status = 'verified';

create extension if not exists pg_trgm with schema extensions;
create index if not exists companies_name_trgm_idx
  on public.companies using gin (name extensions.gin_trgm_ops);
create index if not exists companies_domain_trgm_idx
  on public.companies using gin (domain extensions.gin_trgm_ops);
create index if not exists companies_industry_idx on public.companies (industry);
create index if not exists companies_name_idx on public.companies (name);

create index if not exists orgs_owner_idx on public.orgs (owner_id);
create index if not exists orders_owner_idx on public.orders (owner_id);
create index if not exists lists_owner_idx on public.lists (owner_id);
create index if not exists list_items_list_idx on public.list_items (list_id);
create unique index if not exists list_items_list_person_uidx
  on public.list_items (list_id, person_id);
create index if not exists audit_log_owner_idx on public.audit_log (owner_id);
create index if not exists saved_searches_owner_idx on public.saved_searches (owner_id);
create index if not exists exports_owner_idx on public.exports (owner_id);
drop index if exists public.unlocks_owner_person_idx;
create unique index if not exists unlocks_owner_person_idx
  on public.unlocks (owner_id, person_id)
  where owner_id is not null and person_id is not null;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'companies', 'people', 'orgs', 'team_members', 'admin_users',
    'orders', 'fulfilment_requests', 'tickets', 'privacy_requests', 'data_sources',
    'plans', 'coupons', 'flags', 'lists', 'unlocks', 'saved_searches', 'exports'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
  alter table public.audit_log enable row level security;
  alter table public.list_items enable row level security;
  alter table public.suppressions enable row level security;
end $$;

drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "catalog_read" on public.companies;
create policy "catalog_read" on public.companies
  for select to authenticated using (true);
drop policy if exists "catalog_admin_write" on public.companies;
create policy "catalog_admin_write" on public.companies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "people_read" on public.people;
create policy "people_read" on public.people
  for select to authenticated using (true);
drop policy if exists "people_admin_write" on public.people;
create policy "people_admin_write" on public.people
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on table public.people to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'team_members', 'fulfilment_requests', 'tickets',
    'lists', 'audit_log', 'saved_searches', 'exports'
  ] loop
    execute format('drop policy if exists %I on public.%I', 'tenant_access_' || t, t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin())',
      'tenant_access_' || t, t
    );
  end loop;
end $$;

-- Unlocks spend credits and orders record payments, so customers can only read
-- them. Writes go through security definer functions.
do $$
declare
  t text;
begin
  foreach t in array array['orders', 'unlocks'] loop
    execute format('drop policy if exists %I on public.%I', 'tenant_access_' || t, t);
    execute format('drop policy if exists %I on public.%I', 'tenant_read_' || t, t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (owner_id = auth.uid() or public.is_admin())',
      'tenant_read_' || t, t
    );
  end loop;
end $$;

drop policy if exists "tenant_access_orgs" on public.orgs;
drop policy if exists "orgs_read_own" on public.orgs;
create policy "orgs_read_own" on public.orgs
  for select to authenticated using (owner_id = auth.uid() or public.is_admin());
drop policy if exists "orgs_admin_write" on public.orgs;
create policy "orgs_admin_write" on public.orgs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "list_items_access" on public.list_items;
create policy "list_items_access" on public.list_items
  for all to authenticated
  using (exists (select 1 from public.lists l where l.id = list_id and (l.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.lists l where l.id = list_id and (l.owner_id = auth.uid() or public.is_admin())));

-- Public requests go through submit_privacy_request().
drop policy if exists "privacy_public_submit" on public.privacy_requests;
drop policy if exists "privacy_admin_read" on public.privacy_requests;
create policy "privacy_admin_read" on public.privacy_requests
  for select to authenticated using (public.is_admin());
drop policy if exists "privacy_admin_update" on public.privacy_requests;
create policy "privacy_admin_update" on public.privacy_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "config_read" on public.plans;
create policy "config_read" on public.plans for select to anon, authenticated using (true);
drop policy if exists "config_admin_write" on public.plans;
create policy "config_admin_write" on public.plans
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sources_read" on public.data_sources;
create policy "sources_read" on public.data_sources for select to anon, authenticated using (true);
drop policy if exists "sources_admin_write" on public.data_sources;
create policy "sources_admin_write" on public.data_sources
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "flags_read" on public.flags;
create policy "flags_read" on public.flags for select to anon, authenticated using (true);
drop policy if exists "flags_admin_write" on public.flags;
create policy "flags_admin_write" on public.flags
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_only_coupons" on public.coupons;
create policy "admin_only_coupons" on public.coupons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin_only_users" on public.admin_users;
create policy "admin_only_users" on public.admin_users
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "suppressions_admin_read" on public.suppressions;
create policy "suppressions_admin_read" on public.suppressions
  for select to authenticated using (public.is_admin());

-- A signed-in user may edit their own profile, but only staff can change roles
-- or workspace membership. `auth.uid() is null` covers migrations/service work.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role
      or new.org_id is distinct from old.org_id
      or new.status is distinct from old.status)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only platform admins can change roles, status or workspace membership'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Every new auth user gets a profile and a starter workspace with 100 credits.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_company text;
  v_org_id text;
  v_bonus integer;
begin
  select coalesce((extra ->> 'value')::integer, 100)
    into v_bonus
    from public.flags
   where key = 'signupBonus';
  v_bonus := greatest(0, coalesce(v_bonus, 100));

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_company := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'company'), ''),
    v_name || '''s workspace'
  );
  v_org_id := 'org_' || replace(new.id::text, '-', '');

  insert into public.orgs (
    id, owner_id, name, owner, plan, seats, mrr, credits, used30,
    country, cc, signup, status, health, pay
  ) values (
    v_org_id, new.id, v_company, v_name, 'free', 1, 0, v_bonus, 0,
    nullif(trim(new.raw_user_meta_data ->> 'country'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'cc'), ''),
    (extract(epoch from now()) * 1000)::bigint, 'Active', 100, 'Card'
  )
  on conflict (id) do nothing;

  insert into public.profiles (id, name, email, role, org_id)
  values (new.id, v_name, new.email, 'member', v_org_id)
  on conflict (id) do update set
    name = coalesce(public.profiles.name, excluded.name),
    email = coalesce(public.profiles.email, excluded.email),
    org_id = coalesce(public.profiles.org_id, excluded.org_id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Self-serve signup runs without an email confirmation step.
create or replace function public.auto_confirm_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is not null
     and new.email_confirmed_at is null
     and new.invited_at is null
     and coalesce(new.is_sso_user, false) = false
     and coalesce(new.is_anonymous, false) = false
     and coalesce(new.raw_user_meta_data ->> 'autoConfirm', '') = 'true'
  then
    new.email_confirmed_at := now();
    new.confirmation_token := '';
    new.confirmation_sent_at := null;
    new.raw_user_meta_data := new.raw_user_meta_data - 'autoConfirm';
  end if;
  return new;
end;
$$;

drop trigger if exists auto_confirm_signup on auth.users;
create trigger auto_confirm_signup
  before insert on auth.users
  for each row execute function public.auto_confirm_signup();

-- Atomic credit spend + unlock insert. Returns the newly unlocked ids and the
-- remaining balance; callers should refresh their workspace state from this.
create or replace function public.unlock_people(p_ids text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org public.orgs%rowtype;
  v_ids text[];
  v_already text[];
  v_credits integer;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  perform public.session_require();

  if exists (select 1 from public.flags where key = 'maintenance' and "on") then
    raise exception 'Maintenance mode is on. Unlocks are paused.' using errcode = 'P0001', detail = 'maintenance';
  end if;

  select * into v_org
    from public.orgs
   where owner_id = v_uid
   order by created_at
   limit 1
   for update;
  if not found then
    raise exception 'No workspace found for this account' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(distinct p.id), '{}')
    into v_ids
    from public.people p
   where p.id = any(coalesce(p_ids, '{}'));

  if cardinality(v_ids) = 0 then
    return jsonb_build_object('unlocked', '[]'::jsonb, 'count', 0, 'credits', coalesce(v_org.credits, 0));
  end if;

  select coalesce(array_agg(u.person_id), '{}')
    into v_already
    from public.unlocks u
   where u.owner_id = v_uid
     and u.person_id = any(v_ids);

  v_ids := array(select id from unnest(v_ids) as id where not (id = any(v_already)));

  if cardinality(v_ids) = 0 then
    return jsonb_build_object('unlocked', '[]'::jsonb, 'count', 0, 'credits', coalesce(v_org.credits, 0));
  end if;

  if coalesce(v_org.credits, 0) < cardinality(v_ids) then
    raise exception 'Not enough credits' using errcode = 'P0001', detail = 'insufficient_credits';
  end if;

  insert into public.unlocks (id, owner_id, person_id, company_id, at)
  select 'unl_' || replace(gen_random_uuid()::text, '-', ''), v_uid, p.id, p.company_id,
         (extract(epoch from now()) * 1000)::bigint
    from public.people p
   where p.id = any(v_ids);

  update public.orgs
     set credits = credits - cardinality(v_ids),
         used30 = coalesce(used30, 0) + cardinality(v_ids),
         updated_at = now()
   where id = v_org.id
  returning credits into v_credits;

  return jsonb_build_object(
    'unlocked', to_jsonb(v_ids),
    'count', cardinality(v_ids),
    'credits', v_credits
  );
end;
$$;

revoke all on function public.unlock_people(text[]) from public;
grant execute on function public.unlock_people(text[]) to authenticated;

-- Contact counts for a page of companies, used by the companies table.
create or replace function public.company_contact_counts(p_ids text[])
returns table (company_id text, n integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.company_id, count(*)::int
    from public.people p
   where p.company_id = any(coalesce(p_ids, '{}'))
   group by p.company_id;
$$;

revoke all on function public.company_contact_counts(text[]) from public;
grant execute on function public.company_contact_counts(text[]) to authenticated;

-- Update safe workspace fields (name and merged extra prefs) for the signed-in owner.
-- Credits and plan stay server-controlled through RPCs/payments.
create or replace function public.update_workspace(p_name text default null, p_extra jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org public.orgs%rowtype;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  perform public.session_require();
  update public.orgs
     set name = coalesce(nullif(btrim(coalesce(p_name, '')), ''), name),
         extra = coalesce(extra, '{}'::jsonb) || coalesce(p_extra, '{}'::jsonb),
         updated_at = now()
   where owner_id = v_uid
  returning * into v_org;
  if not found then
    raise exception 'No workspace found for this account' using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'id', v_org.id,
    'name', v_org.name,
    'plan', v_org.plan,
    'credits', coalesce(v_org.credits, 0),
    'extra', v_org.extra
  );
end;
$$;

revoke all on function public.update_workspace(text, jsonb) from public;
grant execute on function public.update_workspace(text, jsonb) to authenticated;

-- Idempotent onboarding checklist step + one-time bonus credits.
create or replace function public.record_checklist_step(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_reward integer;
  v_org public.orgs%rowtype;
  v_check jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  perform public.session_require();
  v_reward := case p_key
    when 'list' then 10
    when 'export' then 10
    when 'invite' then 25
    when 'integrate' then 25
    when 'search' then 0
    when 'unlock' then 0
    else null
  end;
  if v_reward is null then
    raise exception 'Unknown checklist step' using errcode = 'P0001';
  end if;

  select * into v_org
    from public.orgs
   where owner_id = v_uid
   order by created_at
   limit 1
   for update;
  if not found then
    raise exception 'No workspace found for this account' using errcode = 'P0001';
  end if;

  v_check := coalesce(v_org.extra -> 'checklist', '{}'::jsonb);
  if v_check ? p_key then
    return jsonb_build_object(
      'already', true,
      'reward', 0,
      'credits', coalesce(v_org.credits, 0),
      'checklist', v_check
    );
  end if;

  v_check := v_check || jsonb_build_object(p_key, true);
  update public.orgs
     set credits = coalesce(credits, 0) + v_reward,
         extra = coalesce(extra, '{}'::jsonb) || jsonb_build_object('checklist', v_check),
         updated_at = now()
   where id = v_org.id
  returning * into v_org;

  return jsonb_build_object(
    'already', false,
    'reward', v_reward,
    'credits', coalesce(v_org.credits, 0),
    'checklist', v_check
  );
end;
$$;

revoke all on function public.record_checklist_step(text) from public;
grant execute on function public.record_checklist_step(text) to authenticated;

-- Refund one credit for an unlocked contact whose email bounced (once per contact).
create or replace function public.report_bounce(p_person_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_unlock public.unlocks%rowtype;
  v_org_id text;
  v_credits integer;
  v_window integer;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  perform public.session_require();

  if exists (select 1 from public.flags where key = 'selfServeRefund' and not "on") then
    raise exception 'Self-serve bounce refunds are disabled.' using errcode = 'P0001';
  end if;

  select greatest(1, coalesce((extra ->> 'value')::integer, 30))
    into v_window
    from public.flags
   where key = 'bounceDays';
  v_window := coalesce(v_window, 30);

  select * into v_unlock
    from public.unlocks
   where owner_id = v_uid and person_id = p_person_id
   order by at
   limit 1
   for update;
  if not found then
    raise exception 'Contact is not unlocked' using errcode = 'P0001';
  end if;

  select id into v_org_id
    from public.orgs
   where owner_id = v_uid
   order by created_at
   limit 1
   for update;

  if coalesce((v_unlock.extra ->> 'bounced')::boolean, false) then
    select credits into v_credits from public.orgs where id = v_org_id;
    return jsonb_build_object('already', true, 'credits', coalesce(v_credits, 0));
  end if;

  if v_unlock.at is not null
     and (extract(epoch from now()) * 1000 - v_unlock.at) > v_window::bigint * 86400000 then
    raise exception 'The bounce refund window has passed.' using errcode = 'P0001';
  end if;

  update public.unlocks
     set extra = coalesce(extra, '{}'::jsonb)
                 || jsonb_build_object('bounced', true, 'bounced_at', (extract(epoch from now()) * 1000)::bigint),
         updated_at = now()
   where id = v_unlock.id;

  update public.orgs
     set credits = coalesce(credits, 0) + 1,
         updated_at = now()
   where id = v_org_id
  returning credits into v_credits;

  return jsonb_build_object('already', false, 'credits', coalesce(v_credits, 0));
end;
$$;

revoke all on function public.report_bounce(text) from public;
grant execute on function public.report_bounce(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin console RPCs. Every function re-checks platform admin on the server.
-- ---------------------------------------------------------------------------

create or replace function public.admin_require()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if not public.is_admin() then
    raise exception 'Two-factor authentication required' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.admin_require() from public;

create or replace function public.admin_write_audit(p_what text, p_icon text default 'edit')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_who text;
begin
  select coalesce(nullif(btrim(name), ''), nullif(btrim(email), ''), 'Staff')
    into v_who
    from public.profiles
   where id = auth.uid();
  insert into public.audit_log (who, what, when_at, icon, owner_id)
  values (
    coalesce(v_who, 'Staff'),
    coalesce(nullif(btrim(p_what), ''), 'admin action'),
    to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    coalesce(nullif(btrim(p_icon), ''), 'edit'),
    null
  );
end;
$$;

revoke all on function public.admin_write_audit(text, text) from public;

create or replace function public.admin_log(p_what text, p_icon text default 'edit')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require();
  perform public.admin_write_audit(p_what, p_icon);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_log(text, text) from public;
grant execute on function public.admin_log(text, text) to authenticated;

create or replace function public.admin_adjust_credits(
  p_org_id text,
  p_delta integer,
  p_reason text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org public.orgs%rowtype;
  v_reason text;
  v_note text;
  v_credits integer;
begin
  perform public.admin_require();
  if coalesce(p_delta, 0) = 0 then
    raise exception 'Credit adjustment cannot be zero' using errcode = 'P0001';
  end if;
  v_reason := coalesce(nullif(btrim(p_reason), ''), 'Adjustment');
  v_note := btrim(coalesce(p_note, ''));
  if v_note = '' then
    raise exception 'A note is required for credit adjustments' using errcode = 'P0001';
  end if;

  select * into v_org from public.orgs where id = p_org_id for update;
  if not found then
    raise exception 'Workspace not found' using errcode = 'P0001';
  end if;
  if coalesce(v_org.credits, 0) + p_delta < 0 then
    raise exception 'That would make the balance negative' using errcode = 'P0001';
  end if;

  update public.orgs
     set credits = coalesce(credits, 0) + p_delta, updated_at = now()
   where id = v_org.id
  returning credits into v_credits;

  perform public.admin_write_audit(
    format(
      '%s %s credits %s %s (%s: %s)',
      case when p_delta > 0 then 'added' else 'removed' end,
      abs(p_delta),
      case when p_delta > 0 then 'to' else 'from' end,
      coalesce(v_org.name, v_org.id),
      v_reason,
      v_note
    ),
    'coins'
  );

  return jsonb_build_object('org_id', v_org.id, 'credits', v_credits, 'name', v_org.name);
end;
$$;

revoke all on function public.admin_adjust_credits(text, integer, text, text) from public;
grant execute on function public.admin_adjust_credits(text, integer, text, text) to authenticated;

create or replace function public.admin_set_org_status(
  p_org_id text,
  p_status text,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org public.orgs%rowtype;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  perform public.admin_require();
  if p_status not in ('Active', 'Past due', 'Suspended') then
    raise exception 'Unknown workspace status' using errcode = 'P0001';
  end if;
  if p_status = 'Suspended' and v_reason = '' then
    raise exception 'A reason is required to suspend a workspace' using errcode = 'P0001';
  end if;

  select * into v_org from public.orgs where id = p_org_id for update;
  if not found then
    raise exception 'Workspace not found' using errcode = 'P0001';
  end if;
  update public.orgs
     set status = p_status, updated_at = now()
   where id = v_org.id;

  if p_status = 'Suspended' then
    perform public.admin_write_audit(
      format('suspended workspace %s (%s)', coalesce(v_org.name, v_org.id), v_reason),
      'lock'
    );
  elsif p_status = 'Active' then
    perform public.admin_write_audit(
      format('reactivated workspace %s', coalesce(v_org.name, v_org.id)),
      'refresh'
    );
  else
    perform public.admin_write_audit(
      format('marked workspace %s as %s', coalesce(v_org.name, v_org.id), p_status),
      'edit'
    );
  end if;

  return jsonb_build_object('org_id', v_org.id, 'status', p_status);
end;
$$;

revoke all on function public.admin_set_org_status(text, text, text) from public;
grant execute on function public.admin_set_org_status(text, text, text) to authenticated;

create or replace function public.admin_set_user_status(
  p_user_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_email text;
begin
  perform public.admin_require();
  if p_status not in ('Active', 'Locked', 'Suspended') then
    raise exception 'Unknown account status' using errcode = 'P0001';
  end if;
  if p_user_id = auth.uid() and p_status <> 'Active' then
    raise exception 'You cannot lock your own account' using errcode = 'P0001';
  end if;

  select coalesce(nullif(btrim(name), ''), email, p_user_id::text), email
    into v_name, v_email
    from public.profiles
   where id = p_user_id
   for update;
  if not found then
    raise exception 'User not found' using errcode = 'P0001';
  end if;

  update public.profiles
     set status = p_status, updated_at = now()
   where id = p_user_id;

  perform public.admin_write_audit(
    case
      when p_status = 'Active' then format('unlocked account %s', coalesce(v_email, v_name))
      else format('locked account %s', coalesce(v_email, v_name))
    end,
    case when p_status = 'Active' then 'refresh' else 'lock' end
  );

  return jsonb_build_object('id', p_user_id, 'status', p_status);
end;
$$;

revoke all on function public.admin_set_user_status(uuid, text) from public;
grant execute on function public.admin_set_user_status(uuid, text) to authenticated;

create or replace function public.admin_set_staff(
  p_email text,
  p_is_admin boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  perform public.admin_require();
  if v_email = '' then
    raise exception 'Enter an email address' using errcode = 'P0001';
  end if;

  select * into v_profile
    from public.profiles
   where lower(email) = v_email
   order by created_at
   limit 1
   for update;
  if not found then
    raise exception 'No registered account uses that email' using errcode = 'P0001';
  end if;
  if v_profile.id = auth.uid() and not p_is_admin then
    raise exception 'You cannot remove your own admin access' using errcode = 'P0001';
  end if;

  update public.profiles
     set role = case when p_is_admin then 'admin' else 'member' end,
         updated_at = now()
   where id = v_profile.id;

  perform public.admin_write_audit(
    case
      when p_is_admin then format('granted admin access to %s', v_profile.email)
      else format('removed admin access from %s', v_profile.email)
    end,
    'users'
  );

  return jsonb_build_object(
    'id', v_profile.id,
    'name', v_profile.name,
    'email', v_profile.email,
    'role', case when p_is_admin then 'admin' else 'member' end
  );
end;
$$;

revoke all on function public.admin_set_staff(text, boolean) from public;
grant execute on function public.admin_set_staff(text, boolean) to authenticated;

create or replace function public.admin_update_order(
  p_id text,
  p_status text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_note text := btrim(coalesce(p_note, ''));
begin
  perform public.admin_require();
  if p_status not in ('Paid', 'Failed', 'Refunded', 'Pending') then
    raise exception 'Unknown order status' using errcode = 'P0001';
  end if;

  select * into v_order from public.orders where id = p_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0001';
  end if;
  update public.orders
     set status = p_status, updated_at = now()
   where id = v_order.id;

  if p_status = 'Paid' then
    perform public.admin_write_audit(
      format('reconciled %s (Rs %s)', v_order.id, coalesce(v_order.amount, 0)),
      'check'
    );
  elsif p_status = 'Refunded' then
    perform public.admin_write_audit(
      format('refunded %s Rs %s%s', v_order.id, coalesce(v_order.amount, 0),
        case when v_note <> '' then ' (' || v_note || ')' else '' end),
      'refresh'
    );
  else
    perform public.admin_write_audit(
      format('marked %s as %s%s', v_order.id, p_status,
        case when v_note <> '' then ' (' || v_note || ')' else '' end),
      'card'
    );
  end if;

  return jsonb_build_object('id', v_order.id, 'status', p_status);
end;
$$;

revoke all on function public.admin_update_order(text, text, text) from public;
grant execute on function public.admin_update_order(text, text, text) to authenticated;

-- Marks a pending manual-payment order as Paid and fulfils it in one step:
-- adds the credits stored on the order, applies the plan (when it is a plan
-- order) and counts the coupon use. Only admins can call it.
create or replace function public.admin_confirm_order_payment(
  p_id text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_org public.orgs%rowtype;
  v_note text := btrim(coalesce(p_note, ''));
  v_credits integer;
  v_plan text;
  v_months integer;
  v_seats integer;
  v_coupon text;
  v_amount numeric;
  v_credits_after integer;
begin
  perform public.admin_require();
  select * into v_order from public.orders where id = p_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0001';
  end if;
  if v_order.status = 'Paid' then
    raise exception 'Order is already marked paid' using errcode = 'P0001';
  end if;
  if v_order.status = 'Refunded' then
    raise exception 'Refunded orders cannot be marked paid' using errcode = 'P0001';
  end if;

  v_credits := greatest(0, coalesce((v_order.extra ->> 'credits')::integer, 0));
  v_plan := nullif(btrim(coalesce(v_order.extra ->> 'plan', '')), '');
  v_months := greatest(1, coalesce((v_order.extra ->> 'months')::integer, 1));
  v_seats := greatest(1, coalesce((v_order.extra ->> 'seats')::integer, 1));
  v_coupon := nullif(btrim(coalesce(v_order.extra ->> 'coupon', '')), '');
  v_amount := coalesce(v_order.amount, 0);

  select * into v_org from public.orgs where id = v_order.org_id for update;
  if not found and v_order.owner_id is not null then
    select * into v_org
      from public.orgs
     where owner_id = v_order.owner_id
     order by created_at
     limit 1
     for update;
  end if;
  if not found and (v_credits > 0 or v_plan is not null) then
    raise exception 'Workspace not found for this order' using errcode = 'P0001';
  end if;

  if v_org.id is not null then
    update public.orgs
       set credits = coalesce(credits, 0) + v_credits,
           plan = coalesce(v_plan, plan),
           seats = case when v_plan is not null then v_seats else seats end,
           mrr = case when v_plan is not null then round(v_amount / v_months) else mrr end,
           pay = case when v_plan is not null then v_order.method else pay end,
           updated_at = now()
     where id = v_org.id
    returning credits into v_credits_after;
  end if;

  if v_coupon is not null then
    update public.coupons
       set uses = coalesce(uses, 0) + 1, updated_at = now()
     where upper(btrim(code)) = upper(v_coupon);
  end if;

  update public.orders
     set status = 'Paid',
         extra = coalesce(extra, '{}'::jsonb) || jsonb_build_object(
           'paid_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
           'paid_note', v_note
         ),
         updated_at = now()
   where id = v_order.id;

  perform public.admin_write_audit(
    format(
      'confirmed %s (Rs %s)%s for %s',
      v_order.id,
      coalesce(v_order.amount, 0),
      case when v_credits > 0 then format(', added %s credits', v_credits) else '' end,
      coalesce(nullif(v_org.name, ''), v_order.org, 'customer')
    ),
    'check'
  );

  return jsonb_build_object(
    'id', v_order.id,
    'status', 'Paid',
    'org_id', v_org.id,
    'credits_added', v_credits,
    'credits', coalesce(v_credits_after, 0),
    'plan', v_plan
  );
end;
$$;

revoke all on function public.admin_confirm_order_payment(text, text) from public;
grant execute on function public.admin_confirm_order_payment(text, text) to authenticated;

create or replace function public.admin_update_fulfilment_request(
  p_id text,
  p_status text default null,
  p_owner text default null,
  p_progress integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.fulfilment_requests%rowtype;
  v_owner text := nullif(btrim(coalesce(p_owner, '')), '');
  v_next_progress integer;
begin
  perform public.admin_require();
  if p_status is not null
     and p_status not in ('New', 'Queued', 'Sourcing', 'Verifying', 'QA review', 'Delivered') then
    raise exception 'Unknown fulfilment status' using errcode = 'P0001';
  end if;

  select * into v_req from public.fulfilment_requests where id = p_id for update;
  if not found then
    raise exception 'Fulfilment request not found' using errcode = 'P0001';
  end if;

  v_next_progress := coalesce(p_progress, v_req.progress, 0);
  if p_status = 'Delivered' then
    v_next_progress := 100;
  end if;

  update public.fulfilment_requests
     set status = coalesce(p_status, status),
         owner = coalesce(v_owner, owner),
         progress = greatest(0, least(100, v_next_progress)),
         updated_at = now()
   where id = v_req.id
  returning * into v_req;

  if p_status is not null then
    perform public.admin_write_audit(
      format('moved %s to %s', v_req.id, v_req.status),
      'inbox'
    );
  elsif v_owner is not null then
    perform public.admin_write_audit(
      format('assigned %s to %s', v_req.id, v_req.owner),
      'user'
    );
  else
    perform public.admin_write_audit(
      format('updated fulfilment request %s', v_req.id),
      'edit'
    );
  end if;

  return to_jsonb(v_req);
end;
$$;

revoke all on function public.admin_update_fulfilment_request(text, text, text, integer) from public;
grant execute on function public.admin_update_fulfilment_request(text, text, text, integer) to authenticated;

create or replace function public.admin_update_ticket(
  p_id text,
  p_status text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket public.tickets%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform public.admin_require();
  if p_status not in ('Open', 'Pending', 'Solved') then
    raise exception 'Unknown ticket status' using errcode = 'P0001';
  end if;

  select * into v_ticket from public.tickets where id = p_id for update;
  if not found then
    raise exception 'Ticket not found' using errcode = 'P0001';
  end if;

  update public.tickets
     set status = p_status,
         extra = case
           when v_note is null then coalesce(extra, '{}'::jsonb)
           else coalesce(extra, '{}'::jsonb) || jsonb_build_object(
             'reply', v_note,
             'replied_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
           )
         end,
         updated_at = now()
   where id = v_ticket.id
  returning * into v_ticket;

  perform public.admin_write_audit(
    case
      when p_status = 'Solved' then format('closed ticket %s', v_ticket.id)
      when p_status = 'Pending' then format('replied to ticket %s (pending)', v_ticket.id)
      else format('reopened ticket %s', v_ticket.id)
    end,
    'inbox'
  );

  return to_jsonb(v_ticket);
end;
$$;

revoke all on function public.admin_update_ticket(text, text, text) from public;
grant execute on function public.admin_update_ticket(text, text, text) to authenticated;

create or replace function public.admin_complete_privacy_request(p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.privacy_requests%rowtype;
  v_email text;
  v_affected integer := 0;
begin
  perform public.admin_require();
  select * into v_req from public.privacy_requests where id = p_id for update;
  if not found then
    raise exception 'Privacy request not found' using errcode = 'P0001';
  end if;
  if v_req.status = 'Done' then
    return jsonb_build_object('id', v_req.id, 'status', 'Done', 'already', true, 'affected', 0);
  end if;

  v_email := lower(btrim(coalesce(
    nullif(v_req.email, ''),
    case when position('@' in coalesce(v_req.who, '')) > 0 then v_req.who else '' end,
    ''
  )));

  if v_email <> '' and v_req.type in ('Opt-out', 'Deletion') then
    insert into public.suppressions (email, name, reason, request_id)
    values (v_email, v_req.who, v_req.type, v_req.id);

    if v_req.type = 'Deletion' then
      delete from public.list_items
       where person_id in (select id from public.people where lower(email) = v_email);
      delete from public.unlocks
       where person_id in (select id from public.people where lower(email) = v_email);
      with removed as (
        delete from public.people where lower(email) = v_email returning id
      )
      select count(*)::int into v_affected from removed;
    else
      with changed as (
        update public.people
           set email = null,
               phone = null,
               has_phone = false,
               has_whatsapp = false,
               updated_at = now()
         where lower(email) = v_email
         returning id
      )
      select count(*)::int into v_affected from changed;
    end if;
  end if;

  update public.privacy_requests
     set status = 'Done', updated_at = now()
   where id = v_req.id
  returning * into v_req;

  perform public.admin_write_audit(
    format('completed %s %s (%s affected)', lower(v_req.type), v_req.id, v_affected),
    'shield'
  );

  return jsonb_build_object(
    'id', v_req.id,
    'status', 'Done',
    'already', false,
    'affected', v_affected,
    'type', v_req.type
  );
end;
$$;

revoke all on function public.admin_complete_privacy_request(text) from public;
grant execute on function public.admin_complete_privacy_request(text) to authenticated;

create or replace function public.admin_publish_plans(p_plans jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  v_count integer := 0;
begin
  perform public.admin_require();
  if p_plans is null or jsonb_typeof(p_plans) <> 'array' then
    raise exception 'Expected an array of plans' using errcode = 'P0001';
  end if;

  for r in
    select * from jsonb_to_recordset(p_plans) as x(
      id text, name text, monthly integer, credits integer, seats integer, live boolean
    )
  loop
    if coalesce(btrim(r.id), '') = '' then
      continue;
    end if;
    insert into public.plans (id, name, price_pkr, price_usd, credits, is_live, extra)
    values (
      r.id,
      coalesce(nullif(btrim(r.name), ''), r.id),
      greatest(0, coalesce(r.monthly, 0)),
      greatest(0, round(coalesce(r.monthly, 0)::numeric / 280.0)::integer),
      greatest(0, coalesce(r.credits, 0)),
      coalesce(r.live, true),
      jsonb_build_object('seats', greatest(1, coalesce(r.seats, 1)))
    )
    on conflict (id) do update set
      name = excluded.name,
      price_pkr = excluded.price_pkr,
      price_usd = excluded.price_usd,
      credits = excluded.credits,
      is_live = excluded.is_live,
      extra = coalesce(public.plans.extra, '{}'::jsonb) || excluded.extra,
      updated_at = now();
    v_count := v_count + 1;
  end loop;

  perform public.admin_write_audit('published pricing changes', 'tag');
  return jsonb_build_object('updated', v_count);
end;
$$;

revoke all on function public.admin_publish_plans(jsonb) from public;
grant execute on function public.admin_publish_plans(jsonb) to authenticated;

create or replace function public.admin_set_flag(
  p_key text,
  p_on boolean,
  p_extra jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := btrim(coalesce(p_key, ''));
  v_extra jsonb := coalesce(p_extra, '{}'::jsonb);
  v_value text;
begin
  perform public.admin_require();
  if v_key not in (
    'signupBonus', 'bounceDays', 'exitOffer', 'whatsapp',
    'api', 'maintenance', 'selfServeRefund', 'requireMfaStaff'
  ) then
    raise exception 'Unknown flag' using errcode = 'P0001';
  end if;

  insert into public.flags (key, "on", extra)
  values (v_key, coalesce(p_on, false), v_extra)
  on conflict (key) do update set
    "on" = excluded."on",
    extra = coalesce(public.flags.extra, '{}'::jsonb) || excluded.extra,
    updated_at = now();

  v_value := v_extra ->> 'value';
  perform public.admin_write_audit(
    case
      when v_value is not null then format('set %s to %s', v_key, v_value)
      when coalesce(p_on, false) then format('enabled %s', v_key)
      else format('disabled %s', v_key)
    end,
    case when v_value is not null then 'gift' else 'toggle' end
  );

  return jsonb_build_object('key', v_key, 'on', coalesce(p_on, false), 'extra', v_extra);
end;
$$;

revoke all on function public.admin_set_flag(text, boolean, jsonb) from public;
grant execute on function public.admin_set_flag(text, boolean, jsonb) to authenticated;

create or replace function public.admin_data_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_people integer;
  v_verified integer;
  v_companies integer;
  v_unlocks integer;
  v_bounced integer;
  v_suppressions integer;
  v_coverage jsonb;
begin
  perform public.admin_require();

  select count(*)::int into v_people from public.people;
  select count(*)::int into v_verified from public.people where coalesce(verified_days, 9999) <= 90;
  select count(*)::int into v_companies from public.companies;
  select count(*)::int,
         count(*) filter (where coalesce((extra ->> 'bounced')::boolean, false))::int
    into v_unlocks, v_bounced
    from public.unlocks;
  select count(*)::int into v_suppressions from public.suppressions;

  select coalesce(jsonb_agg(jsonb_build_object('country', country, 'count', c) order by c desc), '[]'::jsonb)
    into v_coverage
    from (
      select country, count(*)::int as c
        from public.companies
       where coalesce(btrim(country), '') <> ''
       group by country
       order by c desc
       limit 8
    ) s;

  return jsonb_build_object(
    'people', v_people,
    'verified90', v_verified,
    'companies', v_companies,
    'unlocks', v_unlocks,
    'bounced', v_bounced,
    'suppressions', v_suppressions,
    'coverage', v_coverage
  );
end;
$$;

revoke all on function public.admin_data_stats() from public;
grant execute on function public.admin_data_stats() to authenticated;

-- Public coupon check used by billing before payments are connected.
create or replace function public.validate_coupon(p_code text)
returns table(code text, off integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.code, c.off
    from public.coupons c
   where upper(btrim(c.code)) = upper(btrim(coalesce(p_code, '')))
     and c."on" = true
     and (c."limit" is null or c.uses < c."limit")
   limit 1;
$$;

revoke all on function public.validate_coupon(text) from public;
grant execute on function public.validate_coupon(text) to anon, authenticated;

-- Creates a Pending manual-payment order for the signed-in workspace owner.
-- Price, discount and credits are computed here (never trusted from the browser)
-- from public.plans / public.coupons and the pack table mirrored from
-- src/lib/plans.ts. The admin confirms the payment with admin_confirm_order_payment.
create or replace function public.create_payment_order(
  p_kind text,
  p_item text,
  p_method text,
  p_coupon text default '',
  p_annual boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org public.orgs%rowtype;
  v_plan public.plans%rowtype;
  v_coupon public.coupons%rowtype;
  v_kind text := lower(btrim(coalesce(p_kind, '')));
  v_item text := btrim(coalesce(p_item, ''));
  v_method text := btrim(coalesce(p_method, ''));
  v_code text := upper(btrim(coalesce(p_coupon, '')));
  v_code_used text := '';
  v_list numeric;
  v_discount numeric := 0;
  v_amount numeric;
  v_credits integer := 0;
  v_seats integer := 1;
  v_months integer := 1;
  v_annual boolean := false;
  v_label text;
  v_id text;
  v_ts bigint;
  v_email text;
  v_extra jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;

  if v_method not in ('JazzCash', 'Easypaisa', 'Bank transfer') then
    raise exception 'That payment method is not available yet' using errcode = 'P0001';
  end if;

  select * into v_org
    from public.orgs
   where owner_id = v_uid
   order by created_at
   limit 1;
  if not found then
    raise exception 'No workspace found for this account' using errcode = 'P0001';
  end if;

  if v_kind = 'pack' then
    case v_item
      when '500' then v_list := 500; v_credits := 1000;
      when '2500' then v_list := 2500; v_credits := 5250;
      when '5000' then v_list := 5000; v_credits := 11000;
      when '10000' then v_list := 10000; v_credits := 24000;
      else raise exception 'Unknown credit pack' using errcode = 'P0001';
    end case;
    v_label := 'Credit pack';
  elsif v_kind = 'plan' then
    v_annual := coalesce(p_annual, false);
    select * into v_plan
      from public.plans
     where id = v_item and is_live = true;
    if not found or coalesce(v_plan.price_pkr, 0) <= 0 then
      raise exception 'Unknown or unavailable plan' using errcode = 'P0001';
    end if;
    v_list := case
      when v_annual then round(v_plan.price_pkr * 0.8 * 12)
      else v_plan.price_pkr
    end;
    v_months := case when v_annual then 12 else 1 end;
    v_credits := greatest(0, coalesce(v_plan.credits, 0)) * v_months;
    v_seats := greatest(1, coalesce((v_plan.extra ->> 'seats')::integer, 1));
    v_label := 'Plan · ' || coalesce(v_plan.name, v_plan.id);
  else
    raise exception 'Unknown order type' using errcode = 'P0001';
  end if;

  if v_code <> '' then
    select * into v_coupon
      from public.coupons
     where upper(btrim(code)) = v_code
       and "on" = true
       and ("limit" is null or coalesce(uses, 0) < "limit")
     limit 1;
    if not found or coalesce(v_coupon.off, 0) <= 0 then
      raise exception 'That coupon code is not valid' using errcode = 'P0001';
    end if;
    v_discount := round(v_list * v_coupon.off / 100.0);
    v_code_used := upper(btrim(v_coupon.code));
  end if;

  v_amount := greatest(0, v_list - v_discount);
  v_ts := (extract(epoch from now()) * 1000)::bigint;

  loop
    v_id := 'LS-' || to_char(now() at time zone 'utc', 'YYMMDD') || '-' ||
            upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.orders where id = v_id);
  end loop;

  select email into v_email from public.profiles where id = v_uid;

  v_extra := jsonb_strip_nulls(jsonb_build_object(
    'item', v_kind,
    'credits', v_credits,
    'months', v_months,
    'seats', v_seats,
    'list_price', v_list,
    'discount', v_discount,
    'coupon', nullif(v_code_used, ''),
    'coupon_off', case when v_code_used <> '' then coalesce(v_coupon.off, 0) end,
    'pack_rs', case when v_kind = 'pack' then v_list end,
    'plan', case when v_kind = 'plan' then v_plan.id end,
    'plan_name', case when v_kind = 'plan' then v_plan.name end,
    'annual', case when v_kind = 'plan' then v_annual end,
    'customer_email', nullif(btrim(coalesce(v_email, '')), '')
  ));

  insert into public.orders (id, org, org_id, owner_id, kind, amount, method, status, ts, extra)
  values (v_id, v_org.name, v_org.id, v_uid, v_label, v_amount, v_method, 'Pending', v_ts, v_extra);

  return v_extra || jsonb_build_object(
    'id', v_id,
    'kind', v_label,
    'amount', v_amount,
    'method', v_method,
    'status', 'Pending',
    'org', v_org.name,
    'ts', v_ts
  );
end;
$$;

revoke all on function public.create_payment_order(text, text, text, text, boolean) from public;
grant execute on function public.create_payment_order(text, text, text, text, boolean) to authenticated;

-- Delete the signed-in user's workspace and login. Financial/support history is
-- retained for the admin console with the owner reference cleared.
create or replace function public.delete_workspace()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_who text;
  v_org_ids text[];
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  perform public.session_require();

  select coalesce(nullif(btrim(name), ''), email, 'User'), email
    into v_who, v_name
    from public.profiles
   where id = v_uid;
  select coalesce(array_agg(id), '{}')
    into v_org_ids
    from public.orgs
   where owner_id = v_uid;
  select coalesce(string_agg(coalesce(name, id), ', '), '')
    into v_name
    from public.orgs
   where owner_id = v_uid;

  delete from public.team_members
   where owner_id = v_uid or org_id = any(v_org_ids);
  update public.profiles
     set org_id = null, updated_at = now()
   where org_id = any(v_org_ids) and id <> v_uid;
  delete from public.lists where owner_id = v_uid;
  delete from public.unlocks where owner_id = v_uid;
  delete from public.saved_searches where owner_id = v_uid;
  delete from public.exports where owner_id = v_uid;
  delete from public.orgs where owner_id = v_uid;

  insert into public.audit_log (who, what, when_at, icon, owner_id)
  values (
    coalesce(v_who, 'User'),
    format('deleted workspace %s', coalesce(nullif(v_name, ''), 'account')),
    to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'trash',
    null
  );

  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;

  return jsonb_build_object('deleted', true, 'orgs', cardinality(v_org_ids));
end;
$$;

revoke all on function public.delete_workspace() from public;
grant execute on function public.delete_workspace() to authenticated;

-- Opt-out form: anyone may file a request; staff verify and complete it.
create or replace function public.submit_privacy_request(
  p_type text, p_email text, p_name text default '', p_company text default '', p_details text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_type text := case p_type
    when 'remove' then 'Deletion'
    when 'correct' then 'Correction'
    when 'access' then 'Access request'
    when 'stop-marketing' then 'Opt-out'
  end;
begin
  if v_type is null then
    raise exception 'Unknown request type' using errcode = 'P0001';
  end if;
  if length(v_email) > 254 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then
    raise exception 'Enter a valid email' using errcode = 'P0001';
  end if;
  -- The same open request again is a success, not a second row.
  if exists (
    select 1 from public.privacy_requests
     where email = v_email and type = v_type and status <> 'Done'
  ) then
    return jsonb_build_object('ok', true);
  end if;
  if (select count(*) from public.privacy_requests where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many requests. Please email us instead.' using errcode = 'P0001';
  end if;
  insert into public.privacy_requests (id, type, who, email, received, due, status, extra)
  values (
    'pr_' || replace(gen_random_uuid()::text, '-', ''), v_type, v_email, v_email, 0, 30, 'New',
    jsonb_strip_nulls(jsonb_build_object(
      'name', nullif(left(btrim(coalesce(p_name, '')), 120), ''),
      'company', nullif(left(btrim(coalesce(p_company, '')), 160), ''),
      'details', nullif(left(btrim(coalesce(p_details, '')), 2000), '')
    ))
  );
  return jsonb_build_object('ok', true);
end;
$$;

-- File enrichment: match up to 200 uploaded rows, by email or by name plus
-- company. Returns ids only; contact details still need an unlock.
create or replace function public.enrich_match(p_rows jsonb)
returns table (i integer, person_id text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.session_require();
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 200 then
    raise exception 'Send up to 200 rows at a time' using errcode = 'P0001';
  end if;
  return query
    select r.i, coalesce(
      (select p.id from public.people p
        where r.email <> '' and lower(p.email) = r.email
        order by p.confidence desc, p.id limit 1),
      (select p.id from public.people p join public.companies c on c.id = p.company_id
        where r.name <> '' and p.name in (r.name, initcap(r.name))
          and ((r.domain <> '' and lower(c.domain) = r.domain)
            or (r.company <> '' and lower(c.name) = r.company))
        order by p.confidence desc, p.id limit 1)
    )
    from (
      select (x ->> 'i')::integer as i,
             lower(btrim(coalesce(x ->> 'email', ''))) as email,
             btrim(coalesce(x ->> 'name', '')) as name,
             lower(btrim(coalesce(x ->> 'domain', ''))) as domain,
             lower(btrim(coalesce(x ->> 'company', ''))) as company
        from jsonb_array_elements(p_rows) as x
    ) r;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access hardening. Keep this section last: it narrows Supabase's default
-- grants, which give anon and authenticated full rights on every new object.
-- ---------------------------------------------------------------------------

-- Email, phone and LinkedIn for contacts the caller has already paid for.
create or replace function public.unlocked_contacts(p_ids text[])
returns table (id text, email text, phone text, linkedin text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.session_require();
  return query
    select p.id, p.email, p.phone, p.linkedin
      from public.people p
      join public.unlocks u on u.person_id = p.id
     where u.owner_id = auth.uid()
       and p.id = any(coalesce(p_ids, '{}'));
end;
$$;

-- Contact columns are never readable directly, only through unlocked_contacts().
revoke all on table public.people from public, anon, authenticated;
grant select (
  id, name, first, title, seniority, dept, company, company_id, domain, industry,
  size, city, country, cc, has_phone, has_whatsapp, email_status, confidence,
  verified_days, source, changed_job, created_at, updated_at
) on table public.people to authenticated;

revoke all on table public.companies from public, anon;
revoke insert, update, delete, truncate on table public.unlocks, public.orders
  from public, anon, authenticated;

-- Two-factor and account status apply to every customer table. `profiles`,
-- `plans`, `flags` and `data_sources` stay readable so sign-in can finish.
do $$
declare
  t text;
begin
  foreach t in array array[
    'people', 'companies', 'orgs', 'team_members', 'orders', 'fulfilment_requests',
    'tickets', 'lists', 'list_items', 'unlocks', 'audit_log', 'saved_searches', 'exports'
  ] loop
    execute format('drop policy if exists "session_ok_required" on public.%I', t);
    execute format(
      'create policy "session_ok_required" on public.%I as restrictive for all to authenticated using ((select public.session_ok())) with check ((select public.session_ok()))',
      t
    );
  end loop;
end $$;

drop policy if exists "session_ok_update" on public.profiles;
create policy "session_ok_update" on public.profiles as restrictive
  for update to authenticated
  using ((select public.session_ok())) with check ((select public.session_ok()));

-- Visitors who are not signed in may only check a coupon or file a privacy request.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.validate_coupon(text) to anon, authenticated;
grant execute on function public.submit_privacy_request(text, text, text, text, text) to anon, authenticated;
grant execute on function public.enrich_match(jsonb) to authenticated;
grant execute on function public.session_ok() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.unlocked_contacts(text[]) to authenticated;
revoke execute on function public.session_require() from authenticated;
revoke execute on function public.admin_require() from authenticated;
revoke execute on function public.admin_write_audit(text, text) from authenticated;

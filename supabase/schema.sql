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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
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
end $$;

drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "catalog_read" on public.companies;
create policy "catalog_read" on public.companies
  for select to anon, authenticated using (true);
drop policy if exists "catalog_admin_write" on public.companies;
create policy "catalog_admin_write" on public.companies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "people_read" on public.people;
create policy "people_read" on public.people
  for select to anon, authenticated using (true);
drop policy if exists "people_admin_write" on public.people;
create policy "people_admin_write" on public.people
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

do $$
declare
  t text;
begin
  foreach t in array array[
    'team_members', 'orders', 'fulfilment_requests', 'tickets',
    'lists', 'unlocks', 'audit_log', 'saved_searches', 'exports'
  ] loop
    execute format('drop policy if exists %I on public.%I', 'tenant_access_' || t, t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin())',
      'tenant_access_' || t, t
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

drop policy if exists "privacy_public_submit" on public.privacy_requests;
create policy "privacy_public_submit" on public.privacy_requests
  for insert to anon with check (true);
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

-- A signed-in user may edit their own profile, but only staff can change roles
-- or workspace membership. `auth.uid() is null` covers migrations/service work.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.org_id is distinct from old.org_id)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only workspace admins can change roles or workspace membership'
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
begin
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
    v_org_id, new.id, v_company, v_name, 'free', 1, 0, 100, 0,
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
     set credits = credits - cardinality(v_ids), updated_at = now()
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
grant execute on function public.company_contact_counts(text[]) to anon, authenticated;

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
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;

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

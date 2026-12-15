-- BAHI PAY - Supabase schema (tables + RLS + admin bootstrap helper)
-- Run this once in Supabase SQL Editor.
-- Frontend uses only the publishable/anon key. No service_role key is used in browser files.
--
-- IMPORTANT: worker Auth accounts are created/updated/deleted by the Edge Function
-- `admin-worker-accounts` (see supabase/functions/admin-worker-accounts/index.ts),
-- because raw INSERTs into auth.users are unsafe on hosted Supabase projects.
--
-- This revision adds:
--   * server-side price/total enforcement for worker entry writes
--     (new entries use current rates; historical entries keep their original price/total
--      unless service/type/size or quantity changes; admin manual entry preserved)
--   * idempotent CHECK constraints with preflight data checks
--   * active-worker gating on profiles/settings/services/types/sizes/rates reads
--   * a guard against destructive worker deletion cascades
--   * DB-side normalization of denormalized names in entries
--   * least-privilege EXECUTE on helper functions

create extension if not exists pgcrypto;

-- ---------- Settings (single row) ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  company_name text not null default 'شركتي',
  currency text not null default 'دج',
  updated_at timestamptz not null default now()
);
insert into public.settings (id, company_name, currency)
values (1, 'شركتي', 'دج')
on conflict (id) do nothing;

-- ---------- Workers ----------
create table if not exists public.workers (
  id text primary key,
  name text not null,
  role text not null default '',
  username text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Master data ----------
create table if not exists public.services (
  id text primary key,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.types (
  id text primary key,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sizes (
  id text primary key,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.rates (
  id text primary key,
  service_id text not null references public.services(id) on delete cascade,
  type_id text null references public.types(id) on delete set null,
  size_id text null references public.sizes(id) on delete set null,
  unit_price numeric(12,2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists rates_unique_combo_idx
  on public.rates (service_id, coalesce(type_id, ''), coalesce(size_id, ''));

create table if not exists public.entries (
  id text primary key,
  worker_id text not null references public.workers(id) on delete cascade,
  worker_name text not null default '',
  date date not null,
  service_id text null references public.services(id) on delete set null,
  service_name text not null default '',
  type_id text null references public.types(id) on delete set null,
  type_name text not null default '',
  size_id text null references public.sizes(id) on delete set null,
  size_name text not null default '',
  quantity numeric(12,2) not null default 0,
  unit_price numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists entries_worker_date_idx on public.entries(worker_id, date desc);
create index if not exists entries_date_idx on public.entries(date desc);

create table if not exists public.payments (
  id text primary key,
  worker_id text not null references public.workers(id) on delete cascade,
  worker_name text not null default '',
  amount numeric(12,2) not null default 0,
  date date not null,
  note text not null default '',
  kind text not null check (kind in ('advance', 'wage')),
  created_at timestamptz not null default now()
);
create index if not exists payments_worker_date_idx on public.payments(worker_id, date desc);
create index if not exists payments_date_idx on public.payments(date desc);

-- ---------- Profiles (links auth.users to app role) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'worker')),
  worker_id text null references public.workers(id) on delete set null,
  username text unique,
  created_at timestamptz not null default now()
);

-- ---------- Helper functions used by RLS ----------
-- SECURITY DEFINER is kept intentionally to avoid RLS recursion when reading profiles
-- from inside policies on profiles itself.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.current_worker_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.worker_id from public.profiles p where p.id = auth.uid() limit 1;
$$;

create or replace function public.is_active_worker()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workers w
    where w.id = public.current_worker_id() and w.active = true
  );
$$;

-- Least privilege: no implicit PUBLIC execution.
revoke all on function public.is_admin() from public;
revoke all on function public.current_worker_id() from public;
revoke all on function public.is_active_worker() from public;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.current_worker_id() to authenticated;
grant execute on function public.is_active_worker() to authenticated;

-- ---------- Server-side rate resolution ----------
-- Mirrors findRate() in js/storage.js:
--   1) exact match on service/type/size
--   2) best compatible match by score
--   3) generic fallback (no type, no size)
-- Only active rates are considered. Order matches state.rates (created_at asc).
create or replace function public.resolve_entry_unit_price(
  p_service_id text,
  p_type_id text,
  p_size_id text
)
returns numeric
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_type text := coalesce(p_type_id, '');
  v_size text := coalesce(p_size_id, '');
  v_price numeric;
  v_best_price numeric;
  v_best_score integer := -999;
  v_score integer;
  v_candidate record;
begin
  if p_service_id is null or p_service_id = '' then
    return null;
  end if;

  -- 1) Exact match (including both empty type/size = generic rate).
  select r.unit_price into v_price
  from public.rates r
  where r.active
    and r.service_id = p_service_id
    and coalesce(r.type_id, '') = v_type
    and coalesce(r.size_id, '') = v_size
  order by r.created_at, r.id
  limit 1;
  if found then
    return v_price;
  end if;

  -- 2) Best compatible match using the same scoring as the browser.
  for v_candidate in
    select r.*
    from public.rates r
    where r.active
      and r.service_id = p_service_id
      and (v_type = '' or coalesce(r.type_id, '') = '' or coalesce(r.type_id, '') = v_type)
      and (v_size = '' or coalesce(r.size_id, '') = '' or coalesce(r.size_id, '') = v_size)
    order by r.created_at, r.id
  loop
    v_score := 0;

    if v_type <> '' and coalesce(v_candidate.type_id, '') = v_type then
      v_score := v_score + 4;
    elsif v_type = '' and coalesce(v_candidate.type_id, '') = '' then
      v_score := v_score + 2;
    elsif coalesce(v_candidate.type_id, '') <> '' then
      v_score := v_score - 2;
    end if;

    if v_size <> '' and coalesce(v_candidate.size_id, '') = v_size then
      v_score := v_score + 4;
    elsif v_size = '' and coalesce(v_candidate.size_id, '') = '' then
      v_score := v_score + 2;
    elsif coalesce(v_candidate.size_id, '') <> '' then
      v_score := v_score - 2;
    end if;

    if coalesce(v_candidate.type_id, '') = '' then v_score := v_score + 1; end if;
    if coalesce(v_candidate.size_id, '') = '' then v_score := v_score + 1; end if;

    if v_score > v_best_score then
      v_best_score := v_score;
      v_best_price := v_candidate.unit_price;
    end if;
  end loop;

  if v_best_price is not null then
    return v_best_price;
  end if;

  -- 3) Generic fallback.
  select r.unit_price into v_price
  from public.rates r
  where r.active
    and r.service_id = p_service_id
    and coalesce(r.type_id, '') = ''
    and coalesce(r.size_id, '') = ''
  order by r.created_at, r.id
  limit 1;
  if found then
    return v_price;
  end if;

  return null;
end;
$$;

-- Called only by the trigger function below; no PUBLIC/authenticated grant needed.
revoke all on function public.resolve_entry_unit_price(text, text, text) from public;

-- ---------- Entry trigger: server-side price, total and names ----------
-- INSERT by worker: always fetch the current rate and compute total.
-- UPDATE by worker:
--   * same service/type/size -> keep OLD.unit_price; recompute total only when
--     quantity changed; note/date-only edits keep both price and total unchanged.
--   * changed service/type/size -> fetch new rate and compute total with it.
-- Worker-supplied unit_price/total are always ignored.
-- Admin INSERT/UPDATE keeps its manual unit_price/total.
create or replace function public.entries_apply_server_values()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price numeric;
  v_combo_changed boolean := false;
begin
  if NEW.quantity is null or NEW.quantity <= 0 then
    raise exception 'الكمية يجب أن تكون أكبر من صفر.';
  end if;

  if not public.is_admin() then
    if NEW.worker_id is distinct from public.current_worker_id() then
      raise exception 'لا يمكن إنشاء أو تعديل سجل لعامل آخر.';
    end if;
    if not public.is_active_worker() then
      raise exception 'حساب العامل موقوف.';
    end if;

    if TG_OP = 'UPDATE' then
      -- Worker cannot change the entry identity or its creation timestamp.
      NEW.id := OLD.id;
      NEW.created_at := OLD.created_at;

      -- Normalize NULL and '' so a null type_id and an empty string count as unchanged.
      v_combo_changed :=
        coalesce(NEW.service_id, '') is distinct from coalesce(OLD.service_id, '')
        or coalesce(NEW.type_id, '') is distinct from coalesce(OLD.type_id, '')
        or coalesce(NEW.size_id, '') is distinct from coalesce(OLD.size_id, '');
    else
      v_combo_changed := true;
    end if;

    if v_combo_changed then
      v_price := public.resolve_entry_unit_price(NEW.service_id, NEW.type_id, NEW.size_id);
      if v_price is null then
        raise exception 'لا يوجد سعر نشط مطابق لهذه الخدمة/النوع/الصنف.';
      end if;
      NEW.unit_price := v_price;
      NEW.total := round(NEW.quantity * v_price, 2);

      NEW.worker_name  := coalesce((select w.name from public.workers w where w.id = NEW.worker_id), '');
      NEW.service_name := coalesce((select s.name from public.services s where s.id = NEW.service_id), '');
      NEW.type_name    := coalesce((select t.name from public.types t where t.id = NEW.type_id), '');
      NEW.size_name    := coalesce((select z.name from public.sizes z where z.id = NEW.size_id), '');
    else
      -- Historical entry: preserve the original accounting snapshot.
      NEW.unit_price := OLD.unit_price;
      if NEW.quantity is distinct from OLD.quantity then
        NEW.total := round(NEW.quantity * OLD.unit_price, 2);
      else
        NEW.total := OLD.total;
      end if;
      NEW.worker_name  := OLD.worker_name;
      NEW.service_name := OLD.service_name;
      NEW.type_name    := OLD.type_name;
      NEW.size_name    := OLD.size_name;
    end if;
  else
    -- Admin keeps manual unit_price/total; names still come from master tables.
    NEW.worker_name  := coalesce((select w.name from public.workers w where w.id = NEW.worker_id), '');
    NEW.service_name := coalesce((select s.name from public.services s where s.id = NEW.service_id), '');
    NEW.type_name    := coalesce((select t.name from public.types t where t.id = NEW.type_id), '');
    NEW.size_name    := coalesce((select z.name from public.sizes z where z.id = NEW.size_id), '');
  end if;

  if NEW.unit_price is null or NEW.unit_price < 0 then
    raise exception 'سعر الوحدة يجب ألا يكون سالباً.';
  end if;
  if NEW.total is null or NEW.total < 0 then
    raise exception 'الإجمالي يجب ألا يكون سالباً.';
  end if;

  return NEW;
end;
$$;

-- ---------- Guard against destructive worker deletion ----------
create or replace function public.workers_prevent_destructive_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.entries p where p.worker_id = OLD.id)
     or exists (select 1 from public.payments p where p.worker_id = OLD.id) then
    raise exception 'لا يمكن حذف عامل لديه سجلات أو مدفوعات. استخدم التعطيل بدلاً من الحذف.';
  end if;
  return OLD;
end;
$$;

-- ---------- Illustrative test scenarios (comments only; run manually on staging) ----------
-- Assumption: service 'svc1', type '', size '' has rate 100. A worker entry 'e1' has
-- quantity 5, unit_price 100, total 500. Then admin changes that rate to 120.
--
-- 1) INSERT by worker after the rate change:
--    -- expected: unit_price = 120, total = 1200 for quantity 10
--    -- insert into public.entries (id, worker_id, date, service_id, quantity, unit_price, total)
--    -- values ('e_new', '<worker_id>', current_date, 'svc1', 10, 1, 1);
--    -- Worker-sent unit_price/total (1, 1) are ignored.
--
-- 2) UPDATE note/date only on old entry e1 after rate became 120:
--    -- expected: unit_price = 100, total = 500 (NO change)
--    -- update public.entries set note = 'ملاحظة جديدة', date = current_date where id = 'e1';
--
-- 3) UPDATE quantity only on old entry e1 (5 -> 6) after rate became 120:
--    -- expected: unit_price = 100 (original), total = 600 (6 * 100, NOT 6 * 120)
--    -- update public.entries set quantity = 6 where id = 'e1';
--
-- 4) UPDATE service/type/size on old entry e1 after rate became 120:
--    -- expected: new rate applied, unit_price = 120, total = quantity * 120
--    -- update public.entries set size_id = '<new_size>' where id = 'e1';
--
-- 5) Worker tries to force price/total in any of the above updates:
--    -- expected: both values overwritten by the trigger, never accepted from the client.
--    -- update public.entries set unit_price = 1, total = 1 where id = 'e1';
--
-- 6) Admin manual entry with no matching rate:
--    -- expected: admin unit_price/total preserved as sent.
--    -- insert into public.entries (...) values ('e_admin', '<worker_id>', current_date, 'svc1', 2, 77, 154);
--
-- 7) Admin manually edits price on an existing entry:
--    -- expected: preserved; admin branch does not re-fetch rates.
--    -- update public.entries set unit_price = 90, total = 450 where id = 'e1';

-- ---------- Preflight checks (read-only; they abort with a clear message) ----------
-- لم أفحص بياناتك الفعلية؛ هذه الفحوص تعمل عند تنفيذ الملف على staging/الإنتاج.
-- يمكن أيضاً عرض الصفوف المخالفة يدوياً قبل التنفيذ بالاستعلامات المعلقة أدناه.

-- select 'rates' as src, id, unit_price from public.rates where unit_price is null or unit_price < 0;
-- select 'entries_qty' as src, id, quantity from public.entries where quantity is null or quantity <= 0;
-- select 'entries_price' as src, id, unit_price from public.entries where unit_price is null or unit_price < 0;
-- select 'entries_total' as src, id, total from public.entries where total is null or total < 0;
-- select 'payments_amount' as src, id, amount from public.payments where amount is null or amount <= 0;
-- select 'payments_kind' as src, id, kind from public.payments where kind is null or kind not in ('advance','wage');
-- select 'profiles_role' as src, id, role from public.profiles where role is null or role not in ('admin','worker');
-- select 'entries_formula' as src, id, quantity, unit_price, total
--   from public.entries
--   where total is distinct from round(quantity * unit_price, 2);

do $$
declare n bigint;
begin
  select count(*) into n from public.rates where unit_price is null or unit_price < 0;
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد rates_unit_price_nonneg_ck: توجد % صفوف بسعر سالب أو فارغ.', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.entries where quantity is null or quantity <= 0;
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد entries_quantity_pos_ck: توجد % سجلات بكمية غير صالحة (صفر/سالب/فارغ).', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.entries where unit_price is null or unit_price < 0;
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد entries_unit_price_nonneg_ck: توجد % سجلات بسعر وحدة سالب أو فارغ.', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.entries where total is null or total < 0;
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد entries_total_nonneg_ck: توجد % سجلات بإجمالي سالب أو فارغ.', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.payments where amount is null or amount <= 0;
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد payments_amount_pos_ck: توجد % مدفوعات/سلف بمبلغ غير صالح (صفر/سالب/فارغ).', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.payments where kind is null or kind not in ('advance','wage');
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد payments_kind_allowed_ck: توجد % صفوف بنوع دفع غير معروف.', n;
  end if;
end $$;

do $$
declare n bigint;
begin
  select count(*) into n from public.profiles where role is null or role not in ('admin','worker');
  if n > 0 then
    raise exception 'لا يمكن إضافة قيد profiles_role_allowed_ck: توجد % ملفات بدور غير معروف.', n;
  end if;
end $$;

-- ---------- Idempotent CHECK constraints ----------
-- Added with ALTER TABLE so they also apply to an existing database where
-- CREATE TABLE IF NOT EXISTS would have been a no-op.

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rates'::regclass and conname = 'rates_unit_price_nonneg_ck'
  ) then
    alter table public.rates
      add constraint rates_unit_price_nonneg_ck check (unit_price >= 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.entries'::regclass and conname = 'entries_quantity_pos_ck'
  ) then
    alter table public.entries
      add constraint entries_quantity_pos_ck check (quantity > 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.entries'::regclass and conname = 'entries_unit_price_nonneg_ck'
  ) then
    alter table public.entries
      add constraint entries_unit_price_nonneg_ck check (unit_price >= 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.entries'::regclass and conname = 'entries_total_nonneg_ck'
  ) then
    alter table public.entries
      add constraint entries_total_nonneg_ck check (total >= 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.payments'::regclass and conname = 'payments_amount_pos_ck'
  ) then
    alter table public.payments
      add constraint payments_amount_pos_ck check (amount > 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.payments'::regclass and conname = 'payments_kind_allowed_ck'
  ) then
    alter table public.payments
      add constraint payments_kind_allowed_ck check (kind in ('advance', 'wage'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass and conname = 'profiles_role_allowed_ck'
  ) then
    alter table public.profiles
      add constraint profiles_role_allowed_ck check (role in ('admin', 'worker'));
  end if;
end $$;

-- ---------- Triggers ----------
drop trigger if exists entries_apply_server_values_trg on public.entries;
create trigger entries_apply_server_values_trg
before insert or update on public.entries
for each row execute function public.entries_apply_server_values();

drop trigger if exists workers_prevent_destructive_delete_trg on public.workers;
create trigger workers_prevent_destructive_delete_trg
before delete on public.workers
for each row execute function public.workers_prevent_destructive_delete();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.workers enable row level security;
alter table public.services enable row level security;
alter table public.types enable row level security;
alter table public.sizes enable row level security;
alter table public.rates enable row level security;
alter table public.entries enable row level security;
alter table public.payments enable row level security;

-- profiles: admin everything; worker only own row, and only while active.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated
using (public.is_admin() or (public.is_active_worker() and id = auth.uid()));

drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert" on public.profiles
for insert to authenticated with check (public.is_admin());

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
for update to authenticated
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "profiles_admin_delete" on public.profiles;
create policy "profiles_admin_delete" on public.profiles
for delete to authenticated using (public.is_admin());

-- settings: admin read/write; active worker read; disabled worker denied.
drop policy if exists "settings_select_auth" on public.settings;
drop policy if exists "settings_select_admin_or_active_worker" on public.settings;
create policy "settings_select_admin_or_active_worker" on public.settings
for select to authenticated
using (public.is_admin() or public.is_active_worker());

drop policy if exists "settings_admin_insert" on public.settings;
create policy "settings_admin_insert" on public.settings
for insert to authenticated with check (public.is_admin());

drop policy if exists "settings_admin_update" on public.settings;
create policy "settings_admin_update" on public.settings
for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- workers: unchanged ownership model; admin full, active worker own row only.
drop policy if exists "workers_select_admin_or_self" on public.workers;
create policy "workers_select_admin_or_self" on public.workers
for select to authenticated
using (public.is_admin() or (public.is_active_worker() and id = public.current_worker_id()));

drop policy if exists "workers_admin_insert" on public.workers;
create policy "workers_admin_insert" on public.workers for insert to authenticated with check (public.is_admin());

drop policy if exists "workers_admin_update" on public.workers;
create policy "workers_admin_update" on public.workers for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "workers_admin_delete" on public.workers;
create policy "workers_admin_delete" on public.workers for delete to authenticated using (public.is_admin());

-- Master tables: admin full; active worker read; disabled worker denied.
drop policy if exists "services_select_auth" on public.services;
drop policy if exists "services_select_admin_or_active_worker" on public.services;
create policy "services_select_admin_or_active_worker" on public.services
for select to authenticated using (public.is_admin() or public.is_active_worker());
drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "types_select_auth" on public.types;
drop policy if exists "types_select_admin_or_active_worker" on public.types;
create policy "types_select_admin_or_active_worker" on public.types
for select to authenticated using (public.is_admin() or public.is_active_worker());
drop policy if exists "types_admin_write" on public.types;
create policy "types_admin_write" on public.types
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sizes_select_auth" on public.sizes;
drop policy if exists "sizes_select_admin_or_active_worker" on public.sizes;
create policy "sizes_select_admin_or_active_worker" on public.sizes
for select to authenticated using (public.is_admin() or public.is_active_worker());
drop policy if exists "sizes_admin_write" on public.sizes;
create policy "sizes_admin_write" on public.sizes
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "rates_select_auth" on public.rates;
drop policy if exists "rates_select_admin_or_active_worker" on public.rates;
create policy "rates_select_admin_or_active_worker" on public.rates
for select to authenticated using (public.is_admin() or public.is_active_worker());
drop policy if exists "rates_admin_write" on public.rates;
create policy "rates_admin_write" on public.rates
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- entries: admin full; active worker own rows only.
-- Price/total/names are additionally enforced by the trigger.
drop policy if exists "entries_select_admin_or_own" on public.entries;
create policy "entries_select_admin_or_own" on public.entries
for select to authenticated
using (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()));

drop policy if exists "entries_insert_admin_or_own" on public.entries;
create policy "entries_insert_admin_or_own" on public.entries
for insert to authenticated
with check (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()));

drop policy if exists "entries_update_admin_or_own" on public.entries;
create policy "entries_update_admin_or_own" on public.entries
for update to authenticated
using (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()))
with check (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()));

drop policy if exists "entries_delete_admin_or_own" on public.entries;
create policy "entries_delete_admin_or_own" on public.entries
for delete to authenticated
using (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()));

-- payments: worker can read own and INSERT own advance only.
drop policy if exists "payments_select_admin_or_own" on public.payments;
create policy "payments_select_admin_or_own" on public.payments
for select to authenticated
using (public.is_admin() or (public.is_active_worker() and worker_id = public.current_worker_id()));

drop policy if exists "payments_insert_admin_or_own_advance" on public.payments;
create policy "payments_insert_admin_or_own_advance" on public.payments
for insert to authenticated
with check (
  public.is_admin()
  or (public.is_active_worker() and worker_id = public.current_worker_id() and kind = 'advance')
);

drop policy if exists "payments_update_admin" on public.payments;
create policy "payments_update_admin" on public.payments
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payments_delete_admin" on public.payments;
create policy "payments_delete_admin" on public.payments for delete to authenticated using (public.is_admin());

-- ---------- Admin bootstrap helper ----------
-- Run once after creating the admin Auth user:
-- select public.bootstrap_admin((select id from auth.users where email = 'admin@bahipay.local'), 'admin');
create or replace function public.bootstrap_admin(target_user_id uuid, admin_username text default 'admin')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, worker_id, username)
  values (target_user_id, 'admin', null, admin_username)
  on conflict (id) do update
    set role = 'admin', worker_id = null, username = excluded.username;
end;
$$;
revoke all on function public.bootstrap_admin(uuid, text) from public;
grant execute on function public.bootstrap_admin(uuid, text) to postgres, service_role;

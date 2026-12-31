-- Rest & Relax Reflexsologi PSD, Cawangan Klang: skema
-- Wang disimpan sebagai sen (integer). Masa operasi disimpan sebagai minit dari tengah malam, zon Asia/Kuala_Lumpur.
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('owner','ops','therapist');
create type public.booking_status as enum ('pending','alt_proposed','confirmed','completed','no_show','cancelled');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(full_name) between 1 and 120),
  email text not null default '',
  role public.app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  open_min int not null default 540 check (open_min between 0 and 1439),
  close_min int not null default 1320 check (close_min between 1 and 1440),
  slot_step_min int not null default 30 check (slot_step_min in (10,15,20,30,60)),
  buffer_min int not null default 0 check (buffer_min between 0 and 120),
  horizon_days int not null default 60 check (horizon_days between 1 and 365),
  schedule_enabled boolean not null default false,
  retention_months int not null default 24 check (retention_months between 1 and 120),
  hero_image text, about_image text,
  check (close_min > open_min)
);
create table public.closed_dates (date date primary key, label_ms text not null default '', label_en text not null default '');

create table public.categories (
  id text primary key, sort int not null default 0, name_ms text not null, name_en text not null,
  note_ms text not null default '', note_en text not null default '', sensitive boolean not null default false
);
create table public.services (
  id text primary key, category_id text not null references public.categories(id), sort int not null default 0,
  name_ms text not null, name_en text not null, desc_ms text not null default '', desc_en text not null default '',
  kind text not null default 'service' check (kind in ('service','addon')),
  audience text not null default 'all' check (audience in ('all','men','women','child')),
  guardian boolean not null default false, featured boolean not null default false, active boolean not null default true,
  image_url text, max_qty int not null default 1 check (max_qty between 1 and 50)
);
create table public.variants (
  id text primary key, service_id text not null references public.services(id) on delete cascade, sort int not null default 0,
  name_ms text not null default '', name_en text not null default '',
  price_sen int not null check (price_sen between 0 and 10000000),
  duration_min int check (duration_min between 5 and 720), active boolean not null default true
);
create table public.addon_rules (
  service_id text references public.services(id) on delete cascade, addon_id text references public.services(id) on delete cascade,
  state text not null check (state in ('allowed','blocked')), primary key (service_id, addon_id)
);
create table public.achievements (
  id text primary key, year int not null, sort int not null default 0, award text not null, event text not null default '',
  place text not null default '', highlight text not null default 'none' check (highlight in ('none','main','podium')), active boolean not null default true
);
create table public.wa_templates (
  key text primary key check (key in ('pending','alt_proposed','confirmed','rescheduled','cancelled','completed','no_show')),
  body_ms text not null, body_en text not null,
  -- hanya pemegang tempat tidak sensitif dibenarkan
  check (regexp_replace(body_ms || body_en, '\[(rujukan|nama|tarikh|masa)\]', '', 'g') !~ '\[')
);

create table public.therapists (
  id uuid primary key default gen_random_uuid(), display_name text not null check (length(display_name) between 1 and 80),
  gender text not null check (gender in ('male','female')), active boolean not null default true, public boolean not null default true,
  user_id uuid unique references auth.users(id) on delete set null
);
create table public.therapist_skills (
  therapist_id uuid references public.therapists(id) on delete cascade, service_id text references public.services(id) on delete cascade,
  primary key (therapist_id, service_id)
);
create table public.shifts (
  id uuid primary key default gen_random_uuid(), therapist_id uuid not null references public.therapists(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6), -- 0 = Ahad
  start_min int not null check (start_min between 0 and 1439), end_min int not null check (end_min between 1 and 1440),
  break_start int, break_end int,
  check (end_min > start_min),
  check ((break_start is null and break_end is null) or (break_start >= start_min and break_end <= end_min and break_end > break_start))
);
create index on public.shifts (therapist_id, weekday);
create table public.time_off (
  id uuid primary key default gen_random_uuid(), therapist_id uuid not null references public.therapists(id) on delete cascade,
  starts_at timestamptz not null, ends_at timestamptz not null, reason text not null default '', check (ends_at > starts_at)
);
create index on public.time_off (therapist_id, starts_at);
create table public.rooms (id uuid primary key default gen_random_uuid(), name text not null, active boolean not null default true);

create table public.bookings (
  id uuid primary key default gen_random_uuid(), ref text not null unique, version int not null default 1,
  status public.booking_status not null default 'pending',
  source text not null check (source in ('web','walk_in')), mode text not null check (mode in ('slot','preferred')),
  lang text not null default 'ms' check (lang in ('ms','en')),
  idempotency_key uuid not null unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  customer_name text not null, phone text not null, gender text not null check (gender in ('male','female','undisclosed')),
  note text not null default '', is_guardian boolean not null default false,
  consent_at timestamptz, anonymised_at timestamptz,
  therapist_pref text not null check (therapist_pref in ('any','male','female')),
  requested_therapist_id uuid references public.therapists(id) on delete set null, requested_start timestamptz not null,
  therapist_id uuid references public.therapists(id) on delete restrict, room_id uuid references public.rooms(id) on delete restrict,
  start_at timestamptz, duration_min int check (duration_min between 5 and 720), block_until timestamptz,
  alt_start timestamptz, alt_therapist_id uuid references public.therapists(id) on delete set null,
  list_total_sen int not null check (list_total_sen >= 0), total_sen int not null check (total_sen >= 0),
  check (status not in ('confirmed','completed') or (therapist_id is not null and start_at is not null and duration_min is not null and block_until > start_at)),
  -- Benteng terakhir terhadap dua pengesahan serentak
  constraint no_therapist_overlap exclude using gist (therapist_id with =, tstzrange(start_at, block_until) with &&) where (status in ('confirmed','completed')),
  constraint no_room_overlap exclude using gist (room_id with =, tstzrange(start_at, block_until) with &&) where (status in ('confirmed','completed') and room_id is not null)
);
create index on public.bookings (status, created_at);
create index on public.bookings (requested_start);
create index on public.bookings (start_at);
create index on public.bookings (phone);
create table public.booking_items (
  id bigint generated always as identity primary key, booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id text not null, variant_id text not null, -- rujukan sejarah sahaja, tiada FK supaya katalog bebas berubah
  name_ms text not null, name_en text not null, variant_ms text not null default '', variant_en text not null default '',
  qty int not null check (qty > 0), unit_price_sen int not null check (unit_price_sen >= 0), duration_min int,
  is_addon boolean not null default false, needs_check boolean not null default false
);
create index on public.booking_items (booking_id);
create table public.booking_events (
  id bigint generated always as identity primary key, booking_id uuid not null references public.bookings(id) on delete cascade,
  at timestamptz not null default clock_timestamp(), actor uuid, actor_name text not null, action text not null, detail jsonb not null default '{}'
);
create index on public.booking_events (booking_id, at);
create table public.payments (
  id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id) on delete cascade,
  amount_sen int not null check (amount_sen <> 0), method text not null check (length(method) between 1 and 40),
  received_at timestamptz not null default now(), recorded_by uuid, recorded_by_name text not null
);
create index on public.payments (booking_id);
create table public.config_audit (
  id bigint generated always as identity primary key, at timestamptz not null default now(), actor uuid, table_name text not null, op text not null, old_row jsonb, new_row jsonb
);
create table public.rate_limits (key text not null, window_start timestamptz not null, hits int not null default 1, primary key (key, window_start));

-- Jejak audit untuk perubahan konfigurasi
create function public.tg_config_audit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.config_audit(actor, table_name, op, old_row, new_row)
  values (auth.uid(), tg_table_name, tg_op, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','settings','closed_dates','categories','services','variants','addon_rules','achievements','wa_templates','therapists','therapist_skills','shifts','time_off','rooms'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.tg_config_audit()', t);
  end loop;
end $$;

-- Pemilik terakhir tidak boleh dibuang atau dinyahaktifkan
create function public.tg_keep_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('keep_owner'));
  if old.role = 'owner' and old.active and not exists (select 1 from public.profiles where role = 'owner' and active) then raise exception 'LAST_OWNER'; end if;
  return null;
end $$;
create trigger keep_owner after update or delete on public.profiles for each row execute function public.tg_keep_owner();

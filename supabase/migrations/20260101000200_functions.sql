-- Logik tempahan. Semua peraturan slot berada di sini supaya tidak boleh dipintas dari pelayar.
create function public.my_role() returns public.app_role language sql stable security definer set search_path = '' as
$$ select role from public.profiles where user_id = auth.uid() and active $$;
create function public.is_staff() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(public.my_role() in ('owner','ops'), false) $$;
create function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(public.my_role() = 'owner', false) $$;
create function public.actor_name() returns text language sql stable security definer set search_path = '' as
$$ select coalesce((select full_name from public.profiles where user_id = auth.uid()), 'Sistem') $$;

create function public.kl(p_date date, p_min int) returns timestamptz language sql immutable set search_path = '' as
$$ select (p_date::timestamp + make_interval(mins => p_min)) at time zone 'Asia/Kuala_Lumpur' $$;

-- Semakan hari dan waktu operasi sahaja
create function public.hours_issues(p_start timestamptz, p_block int, p_allow_past boolean default false) returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare s public.settings; l timestamp := p_start at time zone 'Asia/Kuala_Lumpur'; m int := extract(hour from l)::int * 60 + extract(minute from l)::int; r text[] := '{}';
begin
  select * into s from public.settings where id = 1;
  if p_start < now() and not p_allow_past then r := r || 'PAST'::text; end if;
  if exists (select 1 from public.closed_dates where date = l::date) then r := r || 'CLOSED_DAY'::text; end if;
  if m < s.open_min or m + greatest(coalesce(p_block, 0), 1) > s.close_min then r := r || 'OUTSIDE_HOURS'::text; end if;
  return r;
end $$;

-- Semua sebab satu slot tidak boleh digunakan oleh terapis (dan bilik) tertentu
create function public.slot_issues(p_start timestamptz, p_duration int, p_service text, p_therapist uuid, p_room uuid, p_ignore uuid, p_allow_past boolean default false)
returns text[] language plpgsql stable security definer set search_path = '' as $$
declare buf int; e timestamptz; l timestamp := p_start at time zone 'Asia/Kuala_Lumpur'; m int; m2 int; r text[]; sh record; shift_ok boolean := false; break_hit boolean := false;
begin
  select buffer_min into buf from public.settings where id = 1;
  e := p_start + make_interval(mins => p_duration + buf);
  m := extract(hour from l)::int * 60 + extract(minute from l)::int; m2 := m + p_duration + buf;
  r := public.hours_issues(p_start, p_duration + buf, p_allow_past);
  if not exists (select 1 from public.therapists where id = p_therapist and active) then return r || 'THERAPIST_INACTIVE'::text; end if;
  if not exists (select 1 from public.therapist_skills where therapist_id = p_therapist and service_id = p_service) then r := r || 'NO_SKILL'::text; end if;
  for sh in select * from public.shifts where therapist_id = p_therapist and weekday = extract(dow from l)::int loop
    if m >= sh.start_min and m2 <= sh.end_min then
      if sh.break_start is not null and m < sh.break_end and m2 > sh.break_start then break_hit := true; else shift_ok := true; end if;
    end if;
  end loop;
  if not shift_ok then r := r || case when break_hit then 'ON_BREAK' else 'OFF_SHIFT' end; end if;
  if exists (select 1 from public.time_off where therapist_id = p_therapist and starts_at < e and ends_at > p_start) then r := r || 'ON_LEAVE'::text; end if;
  if exists (select 1 from public.bookings b where b.therapist_id = p_therapist and b.status in ('confirmed','completed') and b.id is distinct from p_ignore and b.start_at < e and b.block_until > p_start) then r := r || 'THERAPIST_BUSY'::text; end if;
  if p_room is not null then
    if exists (select 1 from public.bookings b where b.room_id = p_room and b.status in ('confirmed','completed') and b.id is distinct from p_ignore and b.start_at < e and b.block_until > p_start)
      or not exists (select 1 from public.rooms where id = p_room and active) then r := r || 'ROOM_BUSY'::text; end if;
  elsif exists (select 1 from public.rooms where active) and public.free_room(p_start, e, p_ignore) is null then r := r || 'ROOM_BUSY'::text;
  end if;
  return r;
end $$;
create function public.free_room(p_start timestamptz, p_end timestamptz, p_ignore uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select ro.id from public.rooms ro where ro.active and not exists (
    select 1 from public.bookings b where b.room_id = ro.id and b.status in ('confirmed','completed') and b.id is distinct from p_ignore and b.start_at < p_end and b.block_until > p_start)
  order by ro.name, ro.id limit 1 $$;

-- Jadual dianggap lengkap jika suis dihidupkan dan ada terapis layak yang mempunyai syif
create function public.schedule_ready(p_service text, p_pref text, p_therapist uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select (select schedule_enabled from public.settings where id = 1) and exists (
    select 1 from public.therapists t join public.therapist_skills k on k.therapist_id = t.id and k.service_id = p_service
    where t.active and (p_pref = 'any' or t.gender = p_pref) and (p_therapist is null or t.id = p_therapist) and exists (select 1 from public.shifts s where s.therapist_id = t.id)) $$;

-- Ketersediaan awam: hanya senarai masa, tanpa maklumat pelanggan atau sebab tidak tersedia
create function public.get_availability(p_variant text, p_date date, p_pref text default 'any', p_therapist uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.settings; v record; c public.closed_dates; t int; times int[] := '{}'; ready boolean; today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; blk int;
begin
  select * into s from public.settings where id = 1;
  select va.*, sv.id as sid into v from public.variants va join public.services sv on sv.id = va.service_id where va.id = p_variant and va.active and sv.active and sv.kind = 'service';
  if v is null then raise exception 'SERVICE_UNAVAILABLE'; end if;
  if p_date < today or p_date > today + s.horizon_days then raise exception 'DATE_OUT_OF_RANGE'; end if;
  select * into c from public.closed_dates where date = p_date;
  if found then return jsonb_build_object('mode','closed','label_ms',c.label_ms,'label_en',c.label_en); end if;
  ready := v.duration_min is not null and public.schedule_ready(v.sid, p_pref, p_therapist);
  blk := case when v.duration_min is null then 0 else v.duration_min + s.buffer_min end;
  for t in select generate_series(s.open_min, s.close_min - 1, s.slot_step_min) loop
    if cardinality(public.hours_issues(public.kl(p_date, t), blk)) > 0 then continue; end if;
    if ready and not exists (
      select 1 from public.therapists th where th.active and (p_pref = 'any' or th.gender = p_pref) and (p_therapist is null or th.id = p_therapist)
        and cardinality(public.slot_issues(public.kl(p_date, t), v.duration_min, v.sid, th.id, null, null)) = 0) then continue; end if;
    times := times || t;
  end loop;
  return jsonb_build_object('mode', case when ready then 'slots' else 'preferred' end, 'duration_min', v.duration_min, 'times', to_jsonb(times));
end $$;

create function public.new_ref() returns text language plpgsql volatile security definer set search_path = '' as $$
declare a text := '23456789ABCDEFGHJKMNPQRSTVWXYZ'; r text; b bytea; i int;
begin
  loop
    r := 'RRK-'; b := extensions.gen_random_bytes(16); i := 0;
    while length(r) < 12 and i < 16 loop -- tolak bait berlebihan supaya taburan sekata
      if get_byte(b, i) < 240 then r := r || substr(a, get_byte(b, i) % 30 + 1, 1); end if; i := i + 1;
    end loop;
    exit when length(r) = 12 and not exists (select 1 from public.bookings where ref = r);
  end loop;
  return r;
end $$;

create function public.log_event(p_booking uuid, p_action text, p_detail jsonb) returns void language sql volatile security definer set search_path = '' as
$$ insert into public.booking_events(booking_id, actor, actor_name, action, detail) values (p_booking, auth.uid(), case when auth.uid() is null then 'Pelanggan (laman web)' else public.actor_name() end, p_action, p_detail) $$;

-- Dalaman: sahkan input, kira harga dari pangkalan data dan simpan rekod dengan salinan nama serta harga
create function public.insert_booking(p jsonb, p_source text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  k uuid := (p->>'idempotency_key')::uuid; ex public.bookings; s public.settings; v record; ad jsonb; av record; q int; total int; st timestamptz; d date := (p->>'date')::date; m int := (p->>'time_min')::int;
  pref text := coalesce(p->>'therapist_pref','any'); th uuid := nullif(p->>'therapist_id','')::uuid; bid uuid; md text := 'preferred'; blk int; iss text[]; rule text;
  nm text := btrim(regexp_replace(coalesce(p->>'name',''), '\s+', ' ', 'g')); ph text := p->>'phone'; today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; rf text; seen text[] := '{}';
begin
  if k is null then raise exception 'INVALID_INPUT'; end if;
  perform pg_advisory_xact_lock(hashtextextended(k::text, 1));
  select * into ex from public.bookings where idempotency_key = k;
  if found then return jsonb_build_object('ok', true, 'id', ex.id, 'ref', ex.ref, 'total_sen', ex.list_total_sen, 'mode', ex.mode, 'duplicate', true); end if;

  if length(nm) not between 2 and 100 or ph !~ '^\+[1-9][0-9]{7,14}$' or length(coalesce(p->>'note','')) > 500 or d is null or m is null or m not between 0 and 1439
     or pref not in ('any','male','female') or coalesce(p->>'gender','') not in ('male','female','undisclosed') then raise exception 'INVALID_INPUT'; end if;
  if p_source = 'web' and (p->>'consent')::boolean is not true then raise exception 'CONSENT_REQUIRED'; end if;
  select * into s from public.settings where id = 1;
  select va.*, sv.id as sid, sv.name_ms as sms, sv.name_en as sen, sv.guardian, sv.category_id into v
    from public.variants va join public.services sv on sv.id = va.service_id where va.id = p->>'variant_id' and va.active and sv.active and sv.kind = 'service';
  if v is null then raise exception 'SERVICE_UNAVAILABLE'; end if;
  if th is not null and not exists (select 1 from public.therapists t join public.therapist_skills ks on ks.therapist_id = t.id and ks.service_id = v.sid
     where t.id = th and t.active and (t.public or p_source = 'walk_in') and (pref = 'any' or t.gender = pref)) then raise exception 'THERAPIST_UNAVAILABLE'; end if;
  if d > today + s.horizon_days or (p_source = 'walk_in' and d < today) then raise exception 'DATE_OUT_OF_RANGE'; end if;
  total := v.price_sen;
  for ad in select * from jsonb_array_elements(coalesce(p->'addons','[]')) loop
    q := (ad->>'qty')::int;
    select va.*, sv.id as sid, sv.max_qty, sv.category_id into av from public.variants va join public.services sv on sv.id = va.service_id where va.id = ad->>'variant_id' and va.active and sv.active and sv.kind = 'addon';
    if av is null or q is null or q < 1 or q > av.max_qty or av.category_id <> v.category_id or av.sid = any(seen) then raise exception 'ADDON_NOT_ALLOWED'; end if;
    if exists (select 1 from public.addon_rules where service_id = v.sid and addon_id = av.sid and state = 'blocked') then raise exception 'ADDON_NOT_ALLOWED'; end if;
    seen := seen || av.sid; total := total + av.price_sen * q;
  end loop;
  if p ? 'expected_total_sen' and (p->>'expected_total_sen')::int is distinct from total then raise exception 'PRICE_CHANGED' using detail = total::text; end if;

  st := public.kl(d, m);
  blk := case when v.duration_min is null then 0 else v.duration_min + s.buffer_min end;
  iss := public.hours_issues(st, blk, p_source = 'walk_in');
  if cardinality(iss) > 0 then raise exception '%', iss[1]; end if;
  if v.duration_min is not null and public.schedule_ready(v.sid, pref, th) then
    md := 'slot';
    if p_source = 'web' and ((m - s.open_min) % s.slot_step_min <> 0 or not exists (select 1 from public.therapists t where t.active and (pref = 'any' or t.gender = pref) and (th is null or t.id = th)
       and cardinality(public.slot_issues(st, v.duration_min, v.sid, t.id, null, null)) = 0)) then raise exception 'SLOT_UNAVAILABLE'; end if;
  end if;

  rf := public.new_ref();
  insert into public.bookings(ref, source, mode, lang, idempotency_key, customer_name, phone, gender, note, is_guardian, consent_at, therapist_pref, requested_therapist_id, requested_start, duration_min, list_total_sen, total_sen)
  values (rf, p_source, md, case when p->>'lang' = 'en' then 'en' else 'ms' end, k, nm, ph, p->>'gender', btrim(coalesce(p->>'note','')), v.guardian, case when (p->>'consent')::boolean then now() end, pref, th, st, v.duration_min, total, total)
  returning id into bid;
  insert into public.booking_items(booking_id, service_id, variant_id, name_ms, name_en, variant_ms, variant_en, qty, unit_price_sen, duration_min)
  values (bid, v.sid, v.id, v.sms, v.sen, v.name_ms, v.name_en, 1, v.price_sen, v.duration_min);
  for ad in select * from jsonb_array_elements(coalesce(p->'addons','[]')) loop
    select va.*, sv.id as sid, sv.name_ms as sms, sv.name_en as sen into av from public.variants va join public.services sv on sv.id = va.service_id where va.id = ad->>'variant_id';
    select state into rule from public.addon_rules where service_id = v.sid and addon_id = av.sid;
    insert into public.booking_items(booking_id, service_id, variant_id, name_ms, name_en, variant_ms, variant_en, qty, unit_price_sen, is_addon, needs_check)
    values (bid, av.sid, av.id, av.sms, av.sen, av.name_ms, av.name_en, (ad->>'qty')::int, av.price_sen, true, rule is distinct from 'allowed');
  end loop;
  perform public.log_event(bid, 'created', jsonb_build_object('source', p_source, 'mode', md));
  return jsonb_build_object('ok', true, 'id', bid, 'ref', rf, 'total_sen', total, 'mode', md, 'duplicate', false);
end $$;

-- Dipanggil oleh pelayan (service_role) sahaja. Tidak memulangkan id dalaman.
create function public.create_booking(p jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin return public.insert_booking(p, 'web') - 'id' - 'duplicate'; end $$;

create function public.hit_rate_limit(p_key text, p_limit int, p_window_sec int) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_sec) * p_window_sec); h int;
begin
  insert into public.rate_limits(key, window_start) values (p_key, w) on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1 returning hits into h;
  if h = 1 then delete from public.rate_limits where window_start < now() - interval '2 days'; end if;
  return h <= p_limit;
end $$;

-- ===== Tindakan kakitangan =====
create function public.lock_booking(p_id uuid, p_version int) returns public.bookings language plpgsql volatile security definer set search_path = '' as $$
declare b public.bookings;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  select * into b from public.bookings where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if b.version <> p_version then raise exception 'STALE'; end if;
  return b;
end $$;
create function public.main_service(p_id uuid) returns text language sql stable security definer set search_path = '' as
$$ select service_id from public.booking_items where booking_id = p_id and not is_addon order by id limit 1 $$;

-- Semakan konflik untuk panel: keputusan bagi setiap terapis aktif
create function public.check_slot(p_id uuid, p_start timestamptz, p_duration int, p_room uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare svc text; src text;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if p_duration not between 5 and 720 then raise exception 'INVALID_INPUT'; end if;
  svc := public.main_service(p_id); select source into src from public.bookings where id = p_id;
  return coalesce((select jsonb_agg(jsonb_build_object('therapist_id', t.id, 'issues', to_jsonb(public.slot_issues(p_start, p_duration, svc, t.id, p_room, p_id, src = 'walk_in' and p_start > now() - interval '1 day'))) order by t.display_name)
    from public.therapists t where t.active), '[]');
end $$;

create function public.confirm_booking(p_id uuid, p_version int, p_start timestamptz, p_duration int, p_therapist uuid, p_room uuid, p_agreed boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare b public.bookings; svc text; th uuid := p_therapist; ro uuid := p_room; iss text[]; buf int; cur timestamptz; past boolean; tg text; act text;
begin
  b := public.lock_booking(p_id, p_version);
  if b.status not in ('pending','alt_proposed','confirmed') then raise exception 'BAD_STATUS'; end if;
  if p_start is null or p_duration is null or p_duration not between 5 and 720 then raise exception 'DURATION_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtext('slot:' || (p_start at time zone 'Asia/Kuala_Lumpur')::date));
  svc := public.main_service(p_id); select buffer_min into buf from public.settings where id = 1;
  past := b.source = 'walk_in' and p_start > now() - interval '1 day';
  if th is null then -- tiada keutamaan: pilih terapis layak yang paling lapang pada hari itu
    select t.id into th from public.therapists t where t.active and (b.therapist_pref = 'any' or t.gender = b.therapist_pref) and (b.requested_therapist_id is null or t.id = b.requested_therapist_id)
      and cardinality(public.slot_issues(p_start, p_duration, svc, t.id, p_room, p_id, past)) = 0
    order by (select count(*) from public.bookings x where x.therapist_id = t.id and x.status = 'confirmed' and (x.start_at at time zone 'Asia/Kuala_Lumpur')::date = (p_start at time zone 'Asia/Kuala_Lumpur')::date), t.display_name limit 1;
    if th is null then raise exception 'SLOT_CONFLICT' using detail = 'NO_THERAPIST'; end if;
  end if;
  iss := public.slot_issues(p_start, p_duration, svc, th, ro, p_id, past);
  if cardinality(iss) > 0 then raise exception 'SLOT_CONFLICT' using detail = array_to_string(iss, ','); end if;
  select gender into tg from public.therapists where id = th;
  cur := coalesce(b.start_at, b.requested_start);
  if not coalesce(p_agreed, false) and (p_start <> cur
      or (b.status = 'confirmed' and th <> b.therapist_id)
      or (b.requested_therapist_id is not null and th <> b.requested_therapist_id and th is distinct from b.therapist_id)
      or (b.therapist_pref <> 'any' and tg <> b.therapist_pref)) then raise exception 'AGREEMENT_REQUIRED'; end if;
  if ro is null then ro := public.free_room(p_start, p_start + make_interval(mins => p_duration + buf), p_id); end if;
  act := case when b.status = 'confirmed' then case when p_start = b.start_at then 'updated' else 'rescheduled' end else 'confirmed' end;
  begin
    update public.bookings set status = 'confirmed', start_at = p_start, duration_min = p_duration, block_until = p_start + make_interval(mins => p_duration + buf),
      therapist_id = th, room_id = ro, alt_start = null, alt_therapist_id = null, version = version + 1, updated_at = now() where id = p_id;
  exception when exclusion_violation then raise exception 'SLOT_CONFLICT' using detail = 'THERAPIST_BUSY';
  end;
  perform public.log_event(p_id, act, jsonb_build_object('from_status', b.status, 'from_start', cur, 'to_start', p_start, 'duration_min', p_duration, 'therapist_id', th, 'room_id', ro, 'customer_agreed', coalesce(p_agreed, false)));
end $$;

create function public.propose_alternative(p_id uuid, p_version int, p_start timestamptz, p_therapist uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare b public.bookings; iss text[];
begin
  b := public.lock_booking(p_id, p_version);
  if b.status not in ('pending','alt_proposed','confirmed') then raise exception 'BAD_STATUS'; end if;
  if b.duration_min is not null and p_therapist is not null then iss := public.slot_issues(p_start, b.duration_min, public.main_service(p_id), p_therapist, null, p_id);
  else iss := public.hours_issues(p_start, coalesce(b.duration_min, 0)); end if;
  if cardinality(iss) > 0 then raise exception 'SLOT_CONFLICT' using detail = array_to_string(iss, ','); end if;
  -- tempahan yang sudah disahkan mengekalkan slot asal sehingga pelanggan bersetuju
  update public.bookings set status = case when status = 'confirmed' then status else 'alt_proposed'::public.booking_status end, alt_start = p_start, alt_therapist_id = p_therapist, version = version + 1, updated_at = now() where id = p_id;
  perform public.log_event(p_id, 'alt_proposed', jsonb_build_object('to_start', p_start, 'therapist_id', p_therapist));
end $$;

create function public.set_booking_status(p_id uuid, p_version int, p_status public.booking_status, p_reason text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare b public.bookings;
begin
  b := public.lock_booking(p_id, p_version);
  if not ((p_status = 'cancelled' and b.status in ('pending','alt_proposed','confirmed')) or (p_status in ('completed','no_show') and b.status = 'confirmed')) then raise exception 'BAD_STATUS'; end if;
  if p_status in ('completed','no_show') and b.start_at > now() then raise exception 'NOT_STARTED'; end if;
  update public.bookings set status = p_status, version = version + 1, updated_at = now() where id = p_id;
  perform public.log_event(p_id, p_status::text, jsonb_build_object('from_status', b.status, 'reason', left(coalesce(p_reason, ''), 300)));
end $$;

create function public.set_booking_price(p_id uuid, p_version int, p_total int, p_reason text, p_agreed boolean) returns void language plpgsql volatile security definer set search_path = '' as $$
declare b public.bookings;
begin
  b := public.lock_booking(p_id, p_version);
  if b.status in ('cancelled','no_show') then raise exception 'BAD_STATUS'; end if;
  if p_total is null or p_total not between 0 and 10000000 or length(btrim(coalesce(p_reason, ''))) < 3 then raise exception 'INVALID_INPUT'; end if;
  if p_agreed is not true then raise exception 'AGREEMENT_REQUIRED'; end if;
  update public.bookings set total_sen = p_total, version = version + 1, updated_at = now() where id = p_id;
  perform public.log_event(p_id, 'price_changed', jsonb_build_object('from_sen', b.total_sen, 'to_sen', p_total, 'reason', left(p_reason, 300), 'customer_agreed', true));
end $$;

create function public.record_payment(p_id uuid, p_amount int, p_method text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare paid bigint;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  perform 1 from public.bookings where id = p_id for update; if not found then raise exception 'NOT_FOUND'; end if;
  select coalesce(sum(amount_sen), 0) into paid from public.payments where booking_id = p_id;
  if p_amount is null or p_amount = 0 or abs(p_amount) > 10000000 or paid + p_amount < 0 then raise exception 'INVALID_INPUT'; end if;
  insert into public.payments(booking_id, amount_sen, method, recorded_by, recorded_by_name) values (p_id, p_amount, p_method, auth.uid(), public.actor_name());
  perform public.log_event(p_id, 'payment', jsonb_build_object('amount_sen', p_amount, 'method', p_method));
end $$;

create function public.create_walkin(p jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  return public.insert_booking(p - 'expected_total_sen', 'walk_in');
end $$;

-- Paparan terapis: hanya tugasan sendiri dengan butiran minimum
create function public.my_schedule(p_from date, p_to date) returns table(ref text, start_at timestamptz, duration_min int, customer_first_name text, services_ms text, room text, status public.booking_status)
language sql stable security definer set search_path = '' as $$
  select b.ref, b.start_at, b.duration_min, split_part(b.customer_name, ' ', 1),
    (select string_agg(i.name_ms || case when i.variant_ms <> '' then ' (' || i.variant_ms || ')' else '' end || case when i.qty > 1 then ' ×' || i.qty else '' end, ' + ' order by i.id) from public.booking_items i where i.booking_id = b.id),
    r.name, b.status
  from public.bookings b join public.therapists t on t.id = b.therapist_id and t.user_id = auth.uid() left join public.rooms r on r.id = b.room_id
  where public.my_role() is not null and b.status in ('confirmed','completed','no_show') and b.start_at >= public.kl(p_from, 0) and b.start_at < public.kl(p_to + 1, 0) order by b.start_at $$;

-- Pemadaman data peribadi. Rekod nilai dan servis dikekalkan tanpa identiti.
create function public.anonymise_booking(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  update public.bookings set customer_name = 'Dipadam', phone = '', gender = 'undisclosed', note = '', anonymised_at = now(), version = version + 1 where id = p_id and status in ('completed','no_show','cancelled');
  if not found then raise exception 'BAD_STATUS'; end if;
  update public.booking_events set detail = detail - 'reason' where booking_id = p_id;
  perform public.log_event(p_id, 'anonymised', '{}');
end $$;
create function public.purge_expired() returns int language plpgsql volatile security definer set search_path = '' as $$
declare n int := 0; r record;
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  for r in select b.id from public.bookings b, public.settings s where b.anonymised_at is null and b.status in ('completed','no_show','cancelled') and coalesce(b.start_at, b.requested_start) < now() - make_interval(months => s.retention_months) loop
    perform public.anonymise_booking(r.id); n := n + 1;
  end loop;
  return n;
end $$;

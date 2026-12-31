-- RLS untuk semua jadual, keizinan minimum, dan storan imej.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Pelayan (service_role)
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.create_booking(jsonb), public.hit_rate_limit(text,int,int), public.get_availability(text,date,text,uuid) to service_role;

-- Fungsi yang boleh dipanggil pengguna
grant execute on function public.get_availability(text,date,text,uuid) to anon, authenticated;
grant execute on function public.my_role(), public.is_staff(), public.is_owner() to authenticated, anon;
grant execute on function public.check_slot(uuid,timestamptz,int,uuid), public.confirm_booking(uuid,int,timestamptz,int,uuid,uuid,boolean), public.propose_alternative(uuid,int,timestamptz,uuid),
  public.set_booking_status(uuid,int,public.booking_status,text), public.set_booking_price(uuid,int,int,text,boolean), public.record_payment(uuid,int,text), public.create_walkin(jsonb),
  public.my_schedule(date,date), public.anonymise_booking(uuid), public.purge_expired() to authenticated;

-- Katalog awam
grant select on public.categories, public.services, public.variants, public.addon_rules, public.achievements, public.settings, public.closed_dates to anon, authenticated;
create policy pub_read on public.categories for select using (true);
create policy pub_read on public.services for select using (active or public.is_staff());
create policy pub_read on public.variants for select using (active or public.is_staff());
create policy pub_read on public.addon_rules for select using (true);
create policy pub_read on public.achievements for select using (active or public.is_staff());
create policy pub_read on public.settings for select using (true);
create policy pub_read on public.closed_dates for select using (true);

-- Terapis awam: nama paparan, jantina dan kemahiran sahaja
create view public.public_therapists with (security_barrier) as
  select t.id, t.display_name, t.gender, coalesce(array_agg(k.service_id) filter (where k.service_id is not null), '{}') as services
  from public.therapists t left join public.therapist_skills k on k.therapist_id = t.id where t.active and t.public group by t.id;
revoke all on public.public_therapists from anon, authenticated;
grant select on public.public_therapists to anon, authenticated, service_role;

-- Pemilik: katalog, tetapan, pencapaian, templat
do $$ declare t text; begin
  foreach t in array array['categories','services','variants','addon_rules','achievements','settings','wa_templates'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy owner_ins on public.%I for insert to authenticated with check (public.is_owner())', t);
    execute format('create policy owner_upd on public.%I for update to authenticated using (public.is_owner()) with check (public.is_owner())', t);
    execute format('create policy owner_del on public.%I for delete to authenticated using (public.is_owner())', t);
  end loop;
end $$;
create policy staff_read on public.wa_templates for select to authenticated using (public.is_staff());

-- Pemilik dan admin operasi: jadual
do $$ declare t text; begin
  foreach t in array array['closed_dates','therapists','therapist_skills','shifts','time_off','rooms'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy staff_all on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Tempahan: baca sahaja, dan hanya untuk kakitangan. Semua perubahan melalui fungsi di atas.
do $$ declare t text; begin
  foreach t in array array['bookings','booking_items','booking_events','payments'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy staff_read on public.%I for select to authenticated using (public.is_staff())', t);
  end loop;
end $$;

-- Akses pengguna
grant select, update on public.profiles to authenticated;
create policy self_or_owner on public.profiles for select to authenticated using (user_id = auth.uid() or public.is_owner());
create policy owner_upd on public.profiles for update to authenticated using (public.is_owner()) with check (public.is_owner());
grant select on public.config_audit to authenticated;
create policy owner_read on public.config_audit for select to authenticated using (public.is_owner());

-- Imej laman (baldi awam, hanya pemilik boleh menulis)
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('site', 'site', true, 4194304, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy site_owner_ins on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.is_owner());
create policy site_owner_upd on storage.objects for update to authenticated using (bucket_id = 'site' and public.is_owner());
create policy site_owner_del on storage.objects for delete to authenticated using (bucket_id = 'site' and public.is_owner());

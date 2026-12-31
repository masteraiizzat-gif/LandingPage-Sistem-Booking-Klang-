-- DATA REKAAN untuk pembangunan setempat sahaja (`supabase db reset`). Tidak dijalankan oleh `supabase db push`.
insert into public.therapists(id, display_name, gender) values
  ('00000000-0000-4000-8000-000000000001','Terapis Contoh A','male'),
  ('00000000-0000-4000-8000-000000000002','Terapis Contoh B','female'),
  ('00000000-0000-4000-8000-000000000003','Terapis Contoh C','male');
insert into public.therapist_skills(therapist_id, service_id)
  select t.id, s.id from public.therapists t, public.services s where s.kind = 'service' and s.category_id in ('A','B','E')
  union select '00000000-0000-4000-8000-000000000001', id from public.services where category_id in ('C','G') and kind = 'service'
  union select '00000000-0000-4000-8000-000000000002', id from public.services where category_id in ('D','F');
insert into public.shifts(therapist_id, weekday, start_min, end_min, break_start, break_end)
  select id, d, 540, 1320, case when gender = 'female' then 780 end, case when gender = 'female' then 840 end from public.therapists, generate_series(0,6) d;
insert into public.addon_rules values ('G02','G03','allowed'),('G05','G03','blocked');
update public.settings set schedule_enabled = true;

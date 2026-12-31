-- DIJANA oleh `npm run seed:gen` daripada src/data/seed.ts. Jangan sunting terus.
-- "on conflict do nothing": menjalankan semula tidak menimpa perubahan pemilik.
insert into public.categories (id, sort, name_ms, name_en, note_ms, note_en, sensitive) values
  ('A', 1, 'Refleksologi & penjagaan kaki', 'Reflexology & foot care', '', '', false),
  ('B', 2, 'Urutan tradisional lelaki & wanita', 'Traditional massage for men & women', '', '', false),
  ('C', 3, 'Urutan khas lelaki', 'Specialised massage for men', 'Butiran dibincangkan secara peribadi. Jika anda lebih selesa, tanya admin terus sebelum menempah.', 'Details are discussed in private. If you prefer, ask our admin directly before booking.', true),
  ('D', 4, 'Urutan khas wanita & kanak-kanak', 'Specialised massage for women & children', 'Bagi kanak-kanak, tempahan dibuat atas nama penjaga.', 'For children, bookings are made under the guardian’s name.', false),
  ('E', 5, 'Penjagaan badan', 'Body care', '', '', false),
  ('F', 6, 'Manicure & pedicure', 'Manicure & pedicure', 'Express dibuat tanpa potong kutikel.', 'Express services do not include cuticle cutting.', false),
  ('G', 7, 'Pakej bekam', 'Cupping packages', 'Tambahan cawan hanya boleh ditempah bersama sesi bekam.', 'Additional cups can only be booked together with a cupping session.', false)
on conflict (id) do nothing;

insert into public.services (id, category_id, sort, name_ms, name_en, desc_ms, desc_en, kind, audience, guardian, featured, active, image_url, max_qty) values
  ('A01', 'A', 1, 'Refleksologi Kaki', 'Foot Reflexology', 'Tekanan jari pada titik tapak kaki, sesuai selepas hari yang panjang.', 'Finger pressure on points of the sole, welcome after a long day.', 'service', 'all', false, true, true, null, 1),
  ('A02', 'A', 2, 'Pakej Refleksologi + Cuci Kaki', 'Reflexology + Foot Wash Package', 'Kaki dicuci dahulu, kemudian sesi refleksologi.', 'A foot wash first, followed by a reflexology session.', 'service', 'all', false, false, true, null, 1),
  ('A03', 'A', 3, 'Rendaman Kaki Kering', 'Dry Foot Soak', 'Rendaman haba kering untuk kaki.', 'A dry-heat soak for the feet.', 'service', 'all', false, false, true, null, 1),
  ('A04', 'A', 4, 'Rendaman Kaki Basah', 'Wet Foot Soak', 'Rendaman air suam untuk kaki.', 'A warm-water soak for the feet.', 'service', 'all', false, false, true, null, 1),
  ('B01', 'B', 5, 'Urutan Tangan / Kaki Sahaja', 'Hand / Foot Massage Only', 'Fokus pada tangan atau kaki. Nyatakan pilihan anda dalam nota.', 'Focused on hands or feet. Tell us which in the note.', 'service', 'all', false, false, true, null, 1),
  ('B02', 'B', 6, 'Urutan Separuh Badan (Atas / Bawah)', 'Half Body Massage (Upper / Lower)', 'Bahagian atas atau bawah badan. Nyatakan pilihan anda dalam nota.', 'Upper or lower body. Tell us which in the note.', 'service', 'all', false, false, true, null, 1),
  ('B03', 'B', 7, 'Urutan Relaxing', 'Relaxing Massage', 'Urutan lembut dengan rentak perlahan.', 'A gentle massage at an unhurried pace.', 'service', 'all', false, false, true, null, 1),
  ('B04', 'B', 8, 'Urutan Facial Care', 'Facial Care Massage', 'Urutan dan penjagaan bahagian muka.', 'Massage and care for the face.', 'service', 'all', false, false, true, null, 1),
  ('B05', 'B', 9, 'Urutan Seluruh Badan', 'Full Body Massage', 'Urutan tradisional dari bahu hingga ke kaki.', 'Traditional massage from shoulders to feet.', 'service', 'all', false, true, true, null, 1),
  ('B06', 'B', 10, 'Lymphatic Drainage + Hot Ginger Oil', 'Lymphatic Drainage + Hot Ginger Oil', 'Teknik sapuan ringan bersama minyak halia hangat.', 'Light sweeping strokes with warm ginger oil.', 'service', 'all', false, true, true, null, 1),
  ('C01', 'C', 11, 'Urutan Angin Pasang', 'Angin Pasang Massage', '', '', 'service', 'men', false, false, true, null, 1),
  ('C02', 'C', 12, 'Urutan Cincin Kelakian + Manhood', 'Cincin Kelakian + Manhood Massage', '', '', 'service', 'men', false, false, true, null, 1),
  ('C03', 'C', 13, 'Urutan Prostat', 'Prostate Massage', '', '', 'service', 'men', false, false, true, null, 1),
  ('C04', 'C', 14, 'Urutan Batin (Manhood)', 'Batin (Manhood) Massage', '', '', 'service', 'men', false, false, true, null, 1),
  ('C05', 'C', 15, 'Pakej Urutan Seluruh Badan + Batin', 'Full Body + Batin Massage Package', '', '', 'service', 'men', false, false, true, null, 1),
  ('D01', 'D', 16, 'Urutan Sengkak Perut / Peranakan', 'Sengkak Abdominal / Womb Massage', 'Urutan tradisional bahagian perut untuk wanita.', 'Traditional abdominal massage for women.', 'service', 'women', false, false, true, null, 1),
  ('D02', 'D', 17, 'Urutan Prenatal (Ibu Mengandung)', 'Prenatal Massage (Expectant Mothers)', 'Maklumkan usia kandungan kepada admin supaya kesesuaian dapat disemak.', 'Tell our admin how far along you are so suitability can be checked.', 'service', 'women', false, false, true, null, 1),
  ('D03', 'D', 18, 'Urutan Bayi & Kanak-kanak', 'Baby & Child Massage', 'Penjaga perlu hadir bersama sepanjang sesi.', 'A guardian must be present throughout the session.', 'service', 'child', true, false, true, null, 1),
  ('E01', 'E', 19, 'Body Scrub (Lulur Seluruh Badan)', 'Body Scrub (Full Body Lulur)', 'Lulur seluruh badan untuk kulit yang terasa lebih bersih dan lembut.', 'A full-body lulur that leaves skin feeling cleaner and softer.', 'service', 'all', false, false, true, null, 1),
  ('G01', 'G', 20, 'Bekam Api', 'Fire Cupping', '', '', 'service', 'all', false, false, true, null, 1),
  ('G02', 'G', 21, 'Bekam Darah (19–21 Cawan)', 'Wet Cupping (19–21 Cups)', '', '', 'service', 'all', false, false, true, null, 1),
  ('G03', 'G', 22, 'Tambahan 1 Cawan', 'Additional Cup', '', '', 'addon', 'all', false, false, true, null, 10),
  ('G04', 'G', 23, 'Bekam Angin', 'Dry Cupping', '', '', 'service', 'all', false, false, true, null, 1),
  ('G05', 'G', 24, 'Bekam Kepala (1 Cawan)', 'Head Cupping (1 Cup)', '', '', 'service', 'all', false, false, true, null, 1),
  ('F01', 'F', 50, 'Express Manicure', 'Express Manicure', 'Tanpa potong kutikel.', 'No cuticle cutting.', 'service', 'all', false, false, true, null, 1),
  ('F02', 'F', 51, 'Express Pedicure', 'Express Pedicure', 'Tanpa potong kutikel.', 'No cuticle cutting.', 'service', 'all', false, false, true, null, 1),
  ('F03', 'F', 52, 'Russian Manicure', 'Russian Manicure', '', '', 'service', 'all', false, false, true, null, 1),
  ('F04', 'F', 53, 'Russian Pedicure', 'Russian Pedicure', '', '', 'service', 'all', false, false, true, null, 1)
on conflict (id) do nothing;

insert into public.variants (id, service_id, sort, name_ms, name_en, price_sen, duration_min, active) values
  ('A01-0', 'A01', 1, '', '', 6000, 60, true),
  ('A02-0', 'A02', 1, '', '', 12000, 90, true),
  ('A03-0', 'A03', 1, '', '', 3000, 30, true),
  ('A04-0', 'A04', 1, '', '', 5000, 30, true),
  ('B01-0', 'B01', 1, '', '', 4000, null, true),
  ('B02-0', 'B02', 1, '', '', 7500, null, true),
  ('B03-0', 'B03', 1, '', '', 10000, null, true),
  ('B04-0', 'B04', 1, '', '', 12000, null, true),
  ('B05-0', 'B05', 1, '', '', 15000, 90, true),
  ('B06-0', 'B06', 1, '', '', 28000, 150, true),
  ('C01-0', 'C01', 1, '', '', 18000, null, true),
  ('C02-0', 'C02', 1, '', '', 20000, null, true),
  ('C03-0', 'C03', 1, '', '', 22000, null, true),
  ('C04-0', 'C04', 1, '', '', 35000, null, true),
  ('C05-0', 'C05', 1, '', '', 50000, null, true),
  ('D01-0', 'D01', 1, '', '', 3000, null, true),
  ('D02-0', 'D02', 1, '', '', 5000, null, true),
  ('D03-0', 'D03', 1, '', '', 5000, null, true),
  ('E01-0', 'E01', 1, '', '', 10000, null, true),
  ('G01-0', 'G01', 1, '', '', 8000, null, true),
  ('G02-0', 'G02', 1, '', '', 12000, null, true),
  ('G03-0', 'G03', 1, '', '', 1000, null, true),
  ('G04-0', 'G04', 1, '', '', 6000, null, true),
  ('G05-0', 'G05', 1, '', '', 4000, null, true),
  ('F01-1', 'F01', 1, 'Naked', 'Naked', 2800, null, true),
  ('F01-2', 'F01', 2, 'Polish', 'Polish', 3800, null, true),
  ('F01-3', 'F01', 3, 'Gel', 'Gel', 4800, null, true),
  ('F01-4', 'F01', 4, 'Henna', 'Henna', 6800, null, true),
  ('F02-1', 'F02', 1, 'Naked', 'Naked', 3800, null, true),
  ('F02-2', 'F02', 2, 'Polish', 'Polish', 4800, null, true),
  ('F02-3', 'F02', 3, 'Gel', 'Gel', 5800, null, true),
  ('F02-4', 'F02', 4, 'Henna', 'Henna', 7800, null, true),
  ('F03-1', 'F03', 1, 'Naked', 'Naked', 6800, null, true),
  ('F03-2', 'F03', 2, 'Polish', 'Polish', 8800, null, true),
  ('F03-3', 'F03', 3, 'Gel', 'Gel', 10800, null, true),
  ('F03-4', 'F03', 4, 'Henna', 'Henna', 13800, null, true),
  ('F04-1', 'F04', 1, 'Naked', 'Naked', 7800, null, true),
  ('F04-2', 'F04', 2, 'Polish', 'Polish', 9800, null, true),
  ('F04-3', 'F04', 3, 'Gel', 'Gel', 11800, null, true),
  ('F04-4', 'F04', 4, 'Henna', 'Henna', 14800, null, true)
on conflict (id) do nothing;

insert into public.achievements (id, year, sort, award, event, place, highlight, active) values
  ('P01', 2026, 1, '3rd Place Asian Traditions', 'Asia Massage Championship', 'Phuket, Thailand', 'podium', true),
  ('P02', 2026, 2, '3rd Place Western Traditions', 'Asia Massage Championship', 'Phuket, Thailand', 'podium', true),
  ('P03', 2025, 3, 'Overall Winner', 'World Holistic Massage Championship', 'Singapore', 'main', true),
  ('P04', 2025, 4, 'Global Spa & Beauty Wellness Instructor Award', 'World Massage Association', '', 'none', true),
  ('P05', 2025, 5, '2nd Place', 'Southeast Asia Massage Championship', 'Kuala Lumpur', 'none', true),
  ('P06', 2025, 6, '4th Place', 'World Massage Championship', 'Singapore', 'none', true),
  ('P07', 2025, 7, 'Best Performance Award', 'World Massage Championship', 'Singapore', 'none', true),
  ('P08', 2025, 8, 'Best Spa Wellness Award', 'World Massage Championship', 'Singapore', 'none', true),
  ('P09', 2025, 9, '3rd Place Western Tradition International Category', 'European Massage Championship', 'Paris, France', 'none', true),
  ('P10', 2025, 10, '4th Place Asian Tradition International Category', 'European Massage Championship', 'Paris, France', 'none', true),
  ('P11', 2025, 11, 'Outstanding Personality Award (International Wellness & Healing Coach)', 'Malaysia Education & TVET Award', '', 'none', true),
  ('P12', 2025, 12, 'Legend Pim Choy Award', '', '', 'none', true),
  ('P13', 2025, 13, 'Elite Award (Healthcare)', '', '', 'none', true),
  ('P14', 2025, 14, 'Hall of Fame Kala Awards Lifetime', '', '', 'none', true),
  ('P15', 2025, 15, 'Excellence Mindstone Book of World Record', '', '', 'none', true),
  ('P16', 2025, 16, '1st Place Winner', 'World Body Game Art Tournament Award', '', 'none', true),
  ('P17', 2025, 17, 'World Holistic Spa Wellness Excellence Award', '', 'Singapore', 'none', true),
  ('P18', 2025, 18, 'World Environmental & Hygiene Wellness Award', '', 'Singapore', 'none', true),
  ('P19', 2025, 19, '8th Place Spa Wellness Men Category', 'Malaysia Massage Championship', '', 'none', true),
  ('P20', 2025, 20, 'Overall Winner Men Category', 'Malaysia Massage Championship', '', 'none', true),
  ('P21', 2025, 21, '1st Place Asian Massage Men Category', 'Malaysia Massage Championship', '', 'none', true),
  ('P22', 2025, 22, 'Global Instructor Spa & Beauty Wellness Award', 'World Holistic Massage Championship', 'Singapore', 'none', true)
on conflict (id) do nothing;

insert into public.settings (id, open_min, close_min, slot_step_min, buffer_min, horizon_days, schedule_enabled, retention_months, hero_image, about_image) values
  (1, 540, 1320, 30, 0, 60, false, 24, null, null)
on conflict (id) do nothing;

insert into public.wa_templates (key, body_ms, body_en) values
  ('pending', 'Salam [nama], permintaan tempahan [rujukan] di Rest & Relax Reflexsologi PSD, Klang telah kami terima. Kami sedang menyemak jadual untuk [tarikh], [masa]. Sila tunggu pengesahan kami sebelum hadir. Terima kasih.', 'Hello [nama], we have received booking request [rujukan] at Rest & Relax Reflexsologi PSD, Klang. We are checking the schedule for [tarikh], [masa]. Please wait for our confirmation before coming. Thank you.'),
  ('alt_proposed', 'Salam [nama], bagi tempahan [rujukan], masa yang diminta tidak dapat dipenuhi. Kami boleh tawarkan [tarikh], [masa]. Adakah anda bersetuju? Sila balas mesej ini. Terima kasih.', 'Hello [nama], for booking [rujukan] we are unable to offer the requested time. We can offer [tarikh], [masa]. Does this suit you? Please reply to this message. Thank you.'),
  ('confirmed', 'Salam [nama], tempahan [rujukan] telah DISAHKAN pada [tarikh], [masa]. Alamat: No. 65-1, Tingkat 1, Jalan Batai Laut 4, Taman Intan, 41300 Klang. Jumpa nanti.', 'Hello [nama], booking [rujukan] is CONFIRMED for [tarikh], [masa]. Address: No. 65-1, Level 1, Jalan Batai Laut 4, Taman Intan, 41300 Klang. See you soon.'),
  ('rescheduled', 'Salam [nama], tempahan [rujukan] telah dijadualkan semula ke [tarikh], [masa]. Terima kasih atas persetujuan anda.', 'Hello [nama], booking [rujukan] has been rescheduled to [tarikh], [masa]. Thank you for agreeing to the change.'),
  ('cancelled', 'Salam [nama], tempahan [rujukan] pada [tarikh], [masa] telah dibatalkan. Hubungi kami jika anda ingin memilih masa lain. Terima kasih.', 'Hello [nama], booking [rujukan] on [tarikh], [masa] has been cancelled. Contact us if you would like another time. Thank you.'),
  ('completed', 'Salam [nama], terima kasih kerana berkunjung ke Rest & Relax Reflexsologi PSD, Klang. Rujukan anda [rujukan]. Semoga berjumpa lagi.', 'Hello [nama], thank you for visiting Rest & Relax Reflexsologi PSD, Klang. Your reference is [rujukan]. We hope to see you again.'),
  ('no_show', 'Salam [nama], kami menunggu anda bagi tempahan [rujukan] pada [tarikh], [masa] tetapi anda tidak hadir. Balas mesej ini jika anda ingin menempah masa baharu.', 'Hello [nama], we were expecting you for booking [rujukan] on [tarikh], [masa] but you did not arrive. Reply to this message if you would like a new time.')
on conflict (key) do nothing;

// Sumber tunggal data awal. `npm run seed:gen` menjana migrasi SQL daripada fail ini.
// Selepas pelancaran, pangkalan data ialah sumber sebenar dan diurus melalui /admin.
import type { Achievement, Category, Service, Settings, Variant, WaTemplate, Audience } from '../lib/types';

export const categories: Category[] = [
  { id: 'A', sort: 1, name_ms: 'Refleksologi & penjagaan kaki', name_en: 'Reflexology & foot care', note_ms: '', note_en: '', sensitive: false },
  { id: 'B', sort: 2, name_ms: 'Urutan tradisional lelaki & wanita', name_en: 'Traditional massage for men & women', note_ms: '', note_en: '', sensitive: false },
  { id: 'C', sort: 3, name_ms: 'Urutan khas lelaki', name_en: 'Specialised massage for men', note_ms: 'Butiran dibincangkan secara peribadi. Jika anda lebih selesa, tanya admin terus sebelum menempah.', note_en: 'Details are discussed in private. If you prefer, ask our admin directly before booking.', sensitive: true },
  { id: 'D', sort: 4, name_ms: 'Urutan khas wanita & kanak-kanak', name_en: 'Specialised massage for women & children', note_ms: 'Bagi kanak-kanak, tempahan dibuat atas nama penjaga.', note_en: 'For children, bookings are made under the guardian’s name.', sensitive: false },
  { id: 'E', sort: 5, name_ms: 'Penjagaan badan', name_en: 'Body care', note_ms: '', note_en: '', sensitive: false },
  { id: 'F', sort: 6, name_ms: 'Manicure & pedicure', name_en: 'Manicure & pedicure', note_ms: 'Express dibuat tanpa potong kutikel.', note_en: 'Express services do not include cuticle cutting.', sensitive: false },
  { id: 'G', sort: 7, name_ms: 'Pakej bekam', name_en: 'Cupping packages', note_ms: 'Tambahan cawan hanya boleh ditempah bersama sesi bekam.', note_en: 'Additional cups can only be booked together with a cupping session.', sensitive: false },
];

type Row = [id: string, ms: string, en: string, rm: number, min: number | null, dms: string, den: string, o?: Partial<Service>];
// Tempoh A01–A04 datang daripada helaian “Katalog” pemilik di Google Drive. B05 dan B06 daripada senarai rasmi. Selebihnya belum ditetapkan.
const single: Row[] = [
  ['A01', 'Refleksologi Kaki', 'Foot Reflexology', 60, 60, 'Tekanan jari pada titik tapak kaki, sesuai selepas hari yang panjang.', 'Finger pressure on points of the sole, welcome after a long day.', { featured: true }],
  ['A02', 'Pakej Refleksologi + Cuci Kaki', 'Reflexology + Foot Wash Package', 120, 90, 'Kaki dicuci dahulu, kemudian sesi refleksologi.', 'A foot wash first, followed by a reflexology session.'],
  ['A03', 'Rendaman Kaki Kering', 'Dry Foot Soak', 30, 30, 'Rendaman haba kering untuk kaki.', 'A dry-heat soak for the feet.'],
  ['A04', 'Rendaman Kaki Basah', 'Wet Foot Soak', 50, 30, 'Rendaman air suam untuk kaki.', 'A warm-water soak for the feet.'],
  ['B01', 'Urutan Tangan / Kaki Sahaja', 'Hand / Foot Massage Only', 40, null, 'Fokus pada tangan atau kaki. Nyatakan pilihan anda dalam nota.', 'Focused on hands or feet. Tell us which in the note.'],
  ['B02', 'Urutan Separuh Badan (Atas / Bawah)', 'Half Body Massage (Upper / Lower)', 75, null, 'Bahagian atas atau bawah badan. Nyatakan pilihan anda dalam nota.', 'Upper or lower body. Tell us which in the note.'],
  ['B03', 'Urutan Relaxing', 'Relaxing Massage', 100, null, 'Urutan lembut dengan rentak perlahan.', 'A gentle massage at an unhurried pace.'],
  ['B04', 'Urutan Facial Care', 'Facial Care Massage', 120, null, 'Urutan dan penjagaan bahagian muka.', 'Massage and care for the face.'],
  ['B05', 'Urutan Seluruh Badan', 'Full Body Massage', 150, 90, 'Urutan tradisional dari bahu hingga ke kaki.', 'Traditional massage from shoulders to feet.', { featured: true }],
  ['B06', 'Lymphatic Drainage + Hot Ginger Oil', 'Lymphatic Drainage + Hot Ginger Oil', 280, 150, 'Teknik sapuan ringan bersama minyak halia hangat.', 'Light sweeping strokes with warm ginger oil.', { featured: true }],
  ['C01', 'Urutan Angin Pasang', 'Angin Pasang Massage', 180, null, '', ''],
  ['C02', 'Urutan Cincin Kelakian + Manhood', 'Cincin Kelakian + Manhood Massage', 200, null, '', ''],
  ['C03', 'Urutan Prostat', 'Prostate Massage', 220, null, '', ''],
  ['C04', 'Urutan Batin (Manhood)', 'Batin (Manhood) Massage', 350, null, '', ''],
  ['C05', 'Pakej Urutan Seluruh Badan + Batin', 'Full Body + Batin Massage Package', 500, null, '', ''],
  ['D01', 'Urutan Sengkak Perut / Peranakan', 'Sengkak Abdominal / Womb Massage', 30, null, 'Urutan tradisional bahagian perut untuk wanita.', 'Traditional abdominal massage for women.', { audience: 'women' }],
  ['D02', 'Urutan Prenatal (Ibu Mengandung)', 'Prenatal Massage (Expectant Mothers)', 50, null, 'Maklumkan usia kandungan kepada admin supaya kesesuaian dapat disemak.', 'Tell our admin how far along you are so suitability can be checked.', { audience: 'women' }],
  ['D03', 'Urutan Bayi & Kanak-kanak', 'Baby & Child Massage', 50, null, 'Penjaga perlu hadir bersama sepanjang sesi.', 'A guardian must be present throughout the session.', { audience: 'child', guardian: true }],
  ['E01', 'Body Scrub (Lulur Seluruh Badan)', 'Body Scrub (Full Body Lulur)', 100, null, 'Lulur seluruh badan untuk kulit yang terasa lebih bersih dan lembut.', 'A full-body lulur that leaves skin feeling cleaner and softer.'],
  ['G01', 'Bekam Api', 'Fire Cupping', 80, null, '', ''],
  ['G02', 'Bekam Darah (19–21 Cawan)', 'Wet Cupping (19–21 Cups)', 120, null, '', ''],
  ['G03', 'Tambahan 1 Cawan', 'Additional Cup', 10, null, '', '', { kind: 'addon', max_qty: 10 }],
  ['G04', 'Bekam Angin', 'Dry Cupping', 60, null, '', ''],
  ['G05', 'Bekam Kepala (1 Cawan)', 'Head Cupping (1 Cup)', 40, null, '', ''],
];
const finishes = [['Naked', 'Naked'], ['Polish', 'Polish'], ['Gel', 'Gel'], ['Henna', 'Henna']] as const;
const nails: [string, string, string, number[]][] = [
  ['F01', 'Express Manicure', 'Tanpa potong kutikel.|No cuticle cutting.', [28, 38, 48, 68]],
  ['F02', 'Express Pedicure', 'Tanpa potong kutikel.|No cuticle cutting.', [38, 48, 58, 78]],
  ['F03', 'Russian Manicure', '|', [68, 88, 108, 138]],
  ['F04', 'Russian Pedicure', '|', [78, 98, 118, 148]],
];
const base = { kind: 'service' as const, audience: 'all' as Audience, guardian: false, featured: false, active: true, image_url: null, max_qty: 1 };

export const services: Service[] = [
  ...single.map(([id, ms, en, , , dms, den, o], i) => ({ id, category_id: id[0], sort: i + 1, name_ms: ms, name_en: en, desc_ms: dms, desc_en: den, ...base, ...(id[0] === 'C' ? { audience: 'men' as Audience } : {}), ...o })),
  ...nails.map(([id, n, d], i) => ({ id, category_id: 'F', sort: 50 + i, name_ms: n, name_en: n, desc_ms: d.split('|')[0], desc_en: d.split('|')[1], ...base })),
];
export const variants: Variant[] = [
  ...single.map(([id, , , rm, min]) => ({ id: `${id}-0`, service_id: id, sort: 1, name_ms: '', name_en: '', price_sen: rm * 100, duration_min: min, active: true })),
  ...nails.flatMap(([id, , , p]) => p.map((rm, k) => ({ id: `${id}-${k + 1}`, service_id: id, sort: k + 1, name_ms: finishes[k][0], name_en: finishes[k][1], price_sen: rm * 100, duration_min: null, active: true }))),
];

const A: [number, string, string, string, Achievement['highlight']?][] = [
  [2026, '3rd Place Asian Traditions', 'Asia Massage Championship', 'Phuket, Thailand', 'podium'],
  [2026, '3rd Place Western Traditions', 'Asia Massage Championship', 'Phuket, Thailand', 'podium'],
  [2025, 'Overall Winner', 'World Holistic Massage Championship', 'Singapore', 'main'],
  [2025, 'Global Spa & Beauty Wellness Instructor Award', 'World Massage Association', ''],
  [2025, '2nd Place', 'Southeast Asia Massage Championship', 'Kuala Lumpur'],
  [2025, '4th Place', 'World Massage Championship', 'Singapore'],
  [2025, 'Best Performance Award', 'World Massage Championship', 'Singapore'],
  [2025, 'Best Spa Wellness Award', 'World Massage Championship', 'Singapore'],
  [2025, '3rd Place Western Tradition International Category', 'European Massage Championship', 'Paris, France'],
  [2025, '4th Place Asian Tradition International Category', 'European Massage Championship', 'Paris, France'],
  [2025, 'Outstanding Personality Award (International Wellness & Healing Coach)', 'Malaysia Education & TVET Award', ''],
  [2025, 'Legend Pim Choy Award', '', ''],
  [2025, 'Elite Award (Healthcare)', '', ''],
  [2025, 'Hall of Fame Kala Awards Lifetime', '', ''],
  [2025, 'Excellence Mindstone Book of World Record', '', ''],
  [2025, '1st Place Winner', 'World Body Game Art Tournament Award', ''],
  [2025, 'World Holistic Spa Wellness Excellence Award', '', 'Singapore'],
  [2025, 'World Environmental & Hygiene Wellness Award', '', 'Singapore'],
  [2025, '8th Place Spa Wellness Men Category', 'Malaysia Massage Championship', ''],
  [2025, 'Overall Winner Men Category', 'Malaysia Massage Championship', ''],
  [2025, '1st Place Asian Massage Men Category', 'Malaysia Massage Championship', ''],
  [2025, 'Global Instructor Spa & Beauty Wellness Award', 'World Holistic Massage Championship', 'Singapore'],
];
export const achievements: Achievement[] = A.map(([year, award, event, place, highlight], i) => ({ id: `P${String(i + 1).padStart(2, '0')}`, year, sort: i + 1, award, event, place, highlight: highlight ?? 'none', active: true }));

export const settings: Settings = { open_min: 540, close_min: 1320, slot_step_min: 30, buffer_min: 0, horizon_days: 60, schedule_enabled: false, retention_months: 24, hero_image: null, about_image: null };

export const waTemplates: WaTemplate[] = [
  { key: 'pending', body_ms: 'Salam [nama], permintaan tempahan [rujukan] di Rest & Relax Reflexsologi PSD, Klang telah kami terima. Kami sedang menyemak jadual untuk [tarikh], [masa]. Sila tunggu pengesahan kami sebelum hadir. Terima kasih.', body_en: 'Hello [nama], we have received booking request [rujukan] at Rest & Relax Reflexsologi PSD, Klang. We are checking the schedule for [tarikh], [masa]. Please wait for our confirmation before coming. Thank you.' },
  { key: 'alt_proposed', body_ms: 'Salam [nama], bagi tempahan [rujukan], masa yang diminta tidak dapat dipenuhi. Kami boleh tawarkan [tarikh], [masa]. Adakah anda bersetuju? Sila balas mesej ini. Terima kasih.', body_en: 'Hello [nama], for booking [rujukan] we are unable to offer the requested time. We can offer [tarikh], [masa]. Does this suit you? Please reply to this message. Thank you.' },
  { key: 'confirmed', body_ms: 'Salam [nama], tempahan [rujukan] telah DISAHKAN pada [tarikh], [masa]. Alamat: No. 65-1, Tingkat 1, Jalan Batai Laut 4, Taman Intan, 41300 Klang. Jumpa nanti.', body_en: 'Hello [nama], booking [rujukan] is CONFIRMED for [tarikh], [masa]. Address: No. 65-1, Level 1, Jalan Batai Laut 4, Taman Intan, 41300 Klang. See you soon.' },
  { key: 'rescheduled', body_ms: 'Salam [nama], tempahan [rujukan] telah dijadualkan semula ke [tarikh], [masa]. Terima kasih atas persetujuan anda.', body_en: 'Hello [nama], booking [rujukan] has been rescheduled to [tarikh], [masa]. Thank you for agreeing to the change.' },
  { key: 'cancelled', body_ms: 'Salam [nama], tempahan [rujukan] pada [tarikh], [masa] telah dibatalkan. Hubungi kami jika anda ingin memilih masa lain. Terima kasih.', body_en: 'Hello [nama], booking [rujukan] on [tarikh], [masa] has been cancelled. Contact us if you would like another time. Thank you.' },
  { key: 'completed', body_ms: 'Salam [nama], terima kasih kerana berkunjung ke Rest & Relax Reflexsologi PSD, Klang. Rujukan anda [rujukan]. Semoga berjumpa lagi.', body_en: 'Hello [nama], thank you for visiting Rest & Relax Reflexsologi PSD, Klang. Your reference is [rujukan]. We hope to see you again.' },
  { key: 'no_show', body_ms: 'Salam [nama], kami menunggu anda bagi tempahan [rujukan] pada [tarikh], [masa] tetapi anda tidak hadir. Balas mesej ini jika anda ingin menempah masa baharu.', body_en: 'Hello [nama], we were expecting you for booking [rujukan] on [tarikh], [masa] but you did not arrive. Reply to this message if you would like a new time.' },
];

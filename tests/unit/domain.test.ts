import { describe, expect, it } from 'vitest';
import * as seed from '../../src/data/seed';
import { dict } from '../../src/lib/i18n';
import { fmtDate, fmtTime, klDate, klMin, rm, toIso, addDays } from '../../src/lib/format';
import { bookingSchema, toE164 } from '../../src/lib/input';
import { badTokens, customerMsg, internalCard, renderTemplate, waLink } from '../../src/lib/wa';
import { DemoEngine, freshConfig, seedBookings } from '../../src/demo/engine';
import { SITE } from '../../src/lib/site';
const D = addDays(klDate(), 3);
const inp = (o = {}) => ({ idempotency_key: crypto.randomUUID(), variant_id: 'B05-0', addons: [], therapist_pref: 'any' as const, therapist_id: null, date: D, time_min: 600, name: 'Ujian Rekaan', phone: '+60100000000', gender: 'undisclosed' as const, note: 'nota rahsia', consent: true, lang: 'ms' as const, expected_total_sen: 15000, ...o });
describe('data', () => {
  it('7 kategori, 40 pilihan harga, 22 pencapaian unik', () => {
    expect(seed.categories).toHaveLength(7); expect(seed.variants).toHaveLength(40); expect(seed.achievements).toHaveLength(22); expect(new Set(seed.achievements.map(a => a.year + a.award + a.event)).size).toBe(22); expect(new Set(seed.variants.map(v => v.id)).size).toBe(40);
    const per = seed.categories.map(c => seed.variants.filter(v => seed.services.find(s => s.id === v.service_id)!.category_id === c.id).length); expect(per).toEqual([4, 6, 5, 3, 1, 16, 5]);
  });
  it('setiap harga sepadan dengan senarai rasmi', () => {
    const want: Record<string, number[]> = { A: [60, 120, 30, 50], B: [40, 75, 100, 120, 150, 280], C: [180, 200, 220, 350, 500], D: [30, 50, 50], E: [100], F: [28, 38, 48, 68, 38, 48, 58, 78, 68, 88, 108, 138, 78, 98, 118, 148], G: [80, 120, 10, 60, 40] };
    for (const c in want) expect(seed.variants.filter(v => v.id[0] === c).map(v => v.price_sen / 100)).toEqual(want[c]);
  });
  it('setiap teks mempunyai BM dan EN', () => { for (const [k, v] of Object.entries(dict)) { expect(v[0], k).toBeTruthy(); expect(v[1], k).toBeTruthy(); } for (const s of seed.services) expect(!!s.desc_ms).toBe(!!s.desc_en); });
});
describe('format', () => {
  it('masa Malaysia', () => { expect(toIso('2026-03-01', 1230)).toBe('2026-03-01T12:30:00.000Z'); expect(klMin('2026-03-01T12:30:00Z')).toBe(1230); expect(klDate('2026-03-01T16:00:00Z')).toBe('2026-03-02'); expect(fmtTime(1230, 'ms')).toBe('8.30 malam'); expect(fmtTime(720, 'ms')).toBe('12.00 tengah hari'); expect(fmtTime(1230, 'en')).toBe('8.30 pm'); expect(fmtDate('2026-08-31', 'ms')).toBe('Isnin, 31 Ogos 2026'); expect(rm(14800)).toBe('RM148'); expect(rm(100050)).toBe('RM1,000.50'); });
  it('telefon', () => { expect(toE164('+60', '011-5446 0013')).toBe('+601154460013'); expect(toE164('+60', '60177760284')).toBe('+60177760284'); expect(toE164('+60', '+60 17 776 0284')).toBe('+60177760284'); expect(toE164('+65', '8123 4567')).toBe('+6581234567'); expect(toE164('+60', '123')).toBeNull(); expect(toE164('+60', 'abc')).toBeNull(); });
  it('skema menolak input rosak', () => { expect(bookingSchema.safeParse(inp()).success).toBe(true); expect(bookingSchema.safeParse(inp({ consent: false })).success).toBe(false); expect(bookingSchema.safeParse(inp({ note: 'x'.repeat(501) })).success).toBe(false); });
});
describe('WhatsApp', () => {
  const e = new DemoEngine(freshConfig()); e.create(inp()); const b = e.db.bookings[0];
  it('pautan betul dan tanpa data sensitif', () => {
    const u = new URL(waLink(SITE.adminWa, customerMsg(b.ref, 'ms'))); expect(u.origin + u.pathname).toBe('https://wa.me/601154460013'); expect(u.searchParams.get('text')).toBe(`Salam Admin Klang, saya ingin menyemak tempahan ${b.ref} di Rest & Relax Reflexsologi PSD. Terima kasih.`);
    for (const t of seed.waTemplates) for (const l of ['ms', 'en'] as const) { const m = renderTemplate(t, b, l); expect(m).toContain(b.ref); expect(m).not.toMatch(/\[|Urutan Seluruh|nota rahsia|60100000000/); expect(badTokens(t.body_ms + t.body_en)).toEqual([]); }
    expect(badTokens('Hai [nama] [rawatan]')).toEqual(['rawatan']);
  });
  it('kad dalaman lengkap', () => { const c = internalCard(b, () => 'X'); for (const s of ['TEMPAHAN BAHARU — REST & RELAX REFLEXSOLOGI PSD', b.ref, 'Cawangan Klang', 'Urutan Seluruh Badan', '90 minit', 'RM150', 'nota rahsia', 'MENUNGGU PENGESAHAN']) expect(c).toContain(s); });
});
describe('enjin demo', () => {
  it('mematuhi peraturan slot yang sama', () => {
    const e = new DemoEngine(freshConfig()); const a = e.availability('B05-0', D, 'any', null); expect(a.mode === 'slots' && a.times.includes(1230) && !a.times.includes(1260)).toBe(true);
    expect(e.create(inp({ variant_id: 'B06-0', time_min: 1200, expected_total_sen: 28000 }))).toMatchObject({ ok: false, code: 'OUTSIDE_HOURS' }); expect(e.create(inp({ expected_total_sen: 1 }))).toMatchObject({ code: 'PRICE_CHANGED', total_sen: 15000 }); expect(e.availability('B03-0', D, 'any', null).mode).toBe('preferred');
    const p = inp(); e.create(p); e.create(p); e.create(inp()); expect(e.db.bookings).toHaveLength(2); const [y, x] = e.db.bookings; const th = e.db.therapists[0].id; e.confirm(x.id, 1, toIso(D, 600), 90, th, null, false); expect(() => e.confirm(y.id, 1, toIso(D, 600), 90, th, null, false)).toThrow('SLOT_CONFLICT'); expect(y.status).toBe('pending');
  });
  it('contoh awal dimuatkan', () => { const e = new DemoEngine(freshConfig()); seedBookings(e); expect(e.db.bookings.filter(b => b.status === 'confirmed')).toHaveLength(4); expect(e.db.bookings).toHaveLength(7); });
});

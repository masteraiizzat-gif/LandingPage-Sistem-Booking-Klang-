import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { A, B, C, U, as, at, book, confirm, day, get, input, pool, reset } from './helpers';
import { randomUUID } from 'node:crypto';
beforeEach(reset); afterAll(async () => { await reset(); await pool.end(); });
const avail = async (v: string, d: string, pref = 'any', th: string | null = null) => (await as<{ r: any }>('anon', 'select public.get_availability($1,$2,$3,$4) r', [v, d, pref, th]))[0].r;
const D = day(3);

describe('katalog', () => {
  it('7 kategori, 40 pilihan harga, 22 pencapaian dan harga semakan', async () => {
    const [n] = await as<any>('anon', `select (select count(*) from categories) c, (select count(*) from variants) v, (select count(*) from achievements) a`);
    expect(n).toEqual({ c: 7, v: 40, a: 22 });
    const p = Object.fromEntries((await as<any>('anon', `select id, price_sen from variants`)).map(r => [r.id, r.price_sen]));
    expect([p['F04-4'], p['F01-1'], p['C05-0'], p['G03-0']]).toEqual([14800, 2800, 50000, 1000]);
  });
});
describe('slot', () => {
  it('90 minit pada 8.30 malam diterima, 9 malam tidak', async () => {
    const a = await avail('B05-0', D); expect(a.mode).toBe('slots'); expect(a.times).toContain(1230); expect(a.times).not.toContain(1260);
    const b = await book({ time_min: 1230 }); expect(b.mode).toBe('slot'); await confirm('ops', b, at(D, 1230), 90, A); expect((await get(b.id)).status).toBe('confirmed');
  });
  it('90 minit pada 8.30 malam ditolak jika ada sela', async () => {
    await as('root', 'update public.settings set buffer_min = 15'); expect((await avail('B05-0', D)).times).not.toContain(1230);
    await expect(book({ time_min: 1230 })).rejects.toThrow('OUTSIDE_HOURS');
  });
  it('150 minit pada 8 malam ditolak, 7.30 malam diterima', async () => {
    await expect(book({ variant_id: 'B06-0', time_min: 1200 })).rejects.toThrow('OUTSIDE_HOURS'); expect((await book({ variant_id: 'B06-0', time_min: 1170 })).mode).toBe('slot');
  });
  it('tempoh kosong: mod mohon masa, pengesahan wajib tempoh', async () => {
    expect((await avail('B03-0', D)).mode).toBe('preferred'); const b = await book({ variant_id: 'B03-0' }); expect(b.mode).toBe('preferred');
    await expect(confirm('ops', b, at(D, 600), null, A)).rejects.toThrow('DURATION_REQUIRED'); await confirm('ops', b, at(D, 600), 60, A);
  });
  it('jadual dimatikan: mod mohon masa', async () => { await as('root', 'update public.settings set schedule_enabled = false'); expect((await avail('B05-0', D)).mode).toBe('preferred'); });
  it('hari tutup, masa lampau, rehat, cuti, luar syif, kemahiran', async () => {
    await as('ops', `insert into public.closed_dates values ($1,'Hari Raya','Festive day')`, [day(5)]);
    expect((await avail('B05-0', day(5))).mode).toBe('closed'); await expect(book({ date: day(5) })).rejects.toThrow('CLOSED_DAY');
    await expect(book({ date: day(-1) })).rejects.toThrow('PAST');
    const f = await avail('B05-0', D, 'female'); expect(f.times).not.toContain(720); expect(f.times).toContain(690); expect(f.times).toContain(840); // rehat 1–2 petang
    await as('ops', 'insert into public.time_off(therapist_id, starts_at, ends_at) values ($1,$2,$3)', [B, at(D, 0), at(D, 1439)]); expect((await avail('B05-0', D, 'female')).times).toEqual([]);
    const b = await book({ time_min: 600 }); await expect(confirm('ops', b, at(D, 600), 90, B, true)).rejects.toMatchObject({ message: 'SLOT_CONFLICT', detail: 'ON_LEAVE' });
    await as('root', 'update public.shifts set start_min = 840 where therapist_id = $1', [C]); await expect(confirm('ops', b, at(D, 600), 90, C)).rejects.toMatchObject({ detail: 'OFF_SHIFT' });
    const g = await book({ variant_id: 'G01-0' }); await expect(confirm('ops', g, at(D, 600), 60, C)).rejects.toMatchObject({ detail: expect.stringContaining('NO_SKILL') });
  });
  it('bilik terhad menghalang tempahan kedua walaupun terapis lain lapang', async () => {
    await as('ops', `insert into public.rooms(name) values ('Bilik 1')`); const x = await book(), y = await book(); await confirm('ops', x, at(D, 600), 90, A);
    expect((await get(x.id)).room_id).toBeTruthy(); await expect(confirm('ops', y, at(D, 660), 90, C, true)).rejects.toMatchObject({ detail: 'ROOM_BUSY' }); await confirm('ops', y, at(D, 690), 90, C, true);
  });
});
describe('konflik', () => {
  it('permintaan menunggu tidak mengunci slot; pengesahan menutup slot', async () => {
    await book({ therapist_pref: 'female' }); expect((await avail('B05-0', D, 'female')).times).toContain(600); const b = await book({ therapist_pref: 'female' });
    await confirm('ops', b, at(D, 600), 90, null); expect((await get(b.id)).therapist_id).toBe(B); expect((await avail('B05-0', D, 'female')).times).not.toContain(600);
  });
  it('dua admin mengesahkan slot sama serentak: tepat satu berjaya', async () => {
    for (let i = 0; i < 5; i++) {
      const d = day(6 + i), x = await book({ date: d }), y = await book({ date: d });
      const r = await Promise.allSettled([confirm('ops', x, at(d, 600), 90, A), confirm('owner', y, at(d, 630), 90, A, true)]);
      expect(r.filter(z => z.status === 'fulfilled')).toHaveLength(1);
      expect((r.find(z => z.status === 'rejected') as PromiseRejectedResult).reason.message).toBe('SLOT_CONFLICT');
      expect([(await get(x.id)).status, (await get(y.id)).status].sort()).toEqual(['confirmed', 'pending']);
    }
  });
  it('kekangan pangkalan data menghalang pertindihan walaupun fungsi dipintas', async () => {
    const x = await book(), y = await book(); await confirm('ops', x, at(D, 600), 90, A);
    await expect(as('root', `update public.bookings set status='confirmed', therapist_id=$1, start_at=$2, block_until=$3, duration_min=90 where id=$4`, [A, at(D, 660), at(D, 750), y.id])).rejects.toThrow('no_therapist_overlap');
  });
  it('dua admin membuka rekod sama: yang kedua mendapat STALE', async () => { const x = await book(); await confirm('ops', x, at(D, 600), 90, A); await expect(confirm('owner', x, at(D, 600), 90, C)).rejects.toThrow('STALE'); });
  it('pindaan bertembung ditolak dan rekod asal kekal; perubahan masa perlu persetujuan', async () => {
    const x = await book(), y = await book({ time_min: 720 }); await confirm('ops', x, at(D, 600), 90, A); await confirm('ops', y, at(D, 720), 90, A); y.version++;
    await expect(confirm('ops', y, at(D, 660), 90, A, true)).rejects.toThrow('SLOT_CONFLICT'); expect((await get(y.id)).start_at.toISOString()).toBe(at(D, 720));
    await expect(confirm('ops', y, at(D, 900), 90, A)).rejects.toThrow('AGREEMENT_REQUIRED'); await confirm('ops', y, at(D, 900), 90, A, true);
    const ev = await as<any>('ops', 'select action, actor_name from public.booking_events where booking_id=$1 order by id', [y.id]); expect(ev.map(e => e.action)).toEqual(['created', 'confirmed', 'rescheduled']); expect(ev[2].actor_name).toBe('Admin Ujian');
  });
  it('cadangan masa lain mengekalkan permintaan', async () => {
    const x = await book(); await as('ops', 'select public.propose_alternative($1,$2,$3,$4)', [x.id, 1, at(D, 900), A]); const r = await get(x.id); expect(r.status).toBe('alt_proposed'); expect(r.requested_start.toISOString()).toBe(at(D, 600));
    await expect(confirm('ops', { ...x, version: 2 }, at(D, 900), 90, A)).rejects.toThrow('AGREEMENT_REQUIRED');
  });
});
describe('penghantaran', () => {
  it('klik dua kali serentak menghasilkan satu rekod dan rujukan sama', async () => {
    const p = input(); const r = await Promise.all([1, 2, 3, 4].map(() => as<any>('service', 'select public.create_booking($1) r', [p])));
    expect(new Set(r.map(x => x[0].r.ref)).size).toBe(1); expect(r[0][0].r.ref).toMatch(/^RRK-[2-9A-HJKMNP-TV-Z]{8}$/);
    expect((await as<any>('root', 'select count(*) n from public.bookings where idempotency_key=$1', [p.idempotency_key]))[0].n).toBe(1);
  });
  it('harga diubah pada pelayar ditolak; harga dikira di pelayan', async () => {
    await expect(book({ expected_total_sen: 100 })).rejects.toMatchObject({ message: 'PRICE_CHANGED', detail: '15000' });
    expect((await book({ variant_id: 'G02-0', addons: [{ variant_id: 'G03-0', qty: 3 }], expected_total_sen: 15000 })).total_sen).toBe(15000);
  });
  it('tambahan cawan hanya bersama bekam yang dibenarkan', async () => {
    await expect(book({ addons: [{ variant_id: 'G03-0', qty: 1 }] })).rejects.toThrow('ADDON_NOT_ALLOWED'); await expect(book({ variant_id: 'G05-0', addons: [{ variant_id: 'G03-0', qty: 1 }] })).rejects.toThrow('ADDON_NOT_ALLOWED');
    await expect(book({ variant_id: 'G03-0' })).rejects.toThrow('SERVICE_UNAVAILABLE'); await expect(book({ variant_id: 'G02-0', addons: [{ variant_id: 'G03-0', qty: 99 }] })).rejects.toThrow('ADDON_NOT_ALLOWED');
    const b = await book({ variant_id: 'G01-0', addons: [{ variant_id: 'G03-0', qty: 1 }] }); expect((await as<any>('ops', 'select needs_check from public.booking_items where booking_id=$1 and is_addon', [b.id]))[0].needs_check).toBe(true);
  });
  it('salinan harga dan nama kekal selepas katalog berubah', async () => {
    const b = await book(); await as('owner', `update public.variants set price_sen = 19900 where id='B05-0'`); expect((await get(b.id)).total_sen).toBe(15000);
    expect((await as<any>('ops', 'select unit_price_sen, name_ms from public.booking_items where booking_id=$1', [b.id]))[0]).toEqual({ unit_price_sen: 15000, name_ms: 'Urutan Seluruh Badan' });
    await expect(as('ops', `select public.set_booking_price($1,1,16000,'Tambahan masa',false)`, [b.id])).rejects.toThrow('AGREEMENT_REQUIRED'); await as('ops', `select public.set_booking_price($1,1,16000,'Tambahan masa',true)`, [b.id]);
    const r = await get(b.id); expect([r.list_total_sen, r.total_sen]).toEqual([15000, 16000]);
  });
  it('input tidak sah dan persetujuan wajib', async () => {
    await expect(book({ consent: false })).rejects.toThrow('CONSENT_REQUIRED'); await expect(book({ phone: '0123' })).rejects.toThrow('INVALID_INPUT'); await expect(book({ name: ' ' })).rejects.toThrow('INVALID_INPUT'); await expect(book({ note: 'x'.repeat(501) })).rejects.toThrow('INVALID_INPUT');
  });
  it('had kadar', async () => { const r = []; for (let i = 0; i < 4; i++) r.push((await as<any>('service', `select public.hit_rate_limit('u',3,3600) ok`))[0].ok); expect(r).toEqual([true, true, true, false]); });
});
describe('akses', () => {
  it('pelawat tidak boleh membaca atau menulis data peribadi', async () => {
    await book(); for (const t of ['bookings', 'booking_items', 'booking_events', 'payments', 'profiles', 'therapists', 'config_audit', 'rate_limits', 'wa_templates']) await expect(as('anon', `select * from public.${t}`), t).rejects.toThrow('permission denied');
    await expect(as('anon', 'select public.create_booking($1)', [input()])).rejects.toThrow('permission denied'); await expect(as('anon', `update public.variants set price_sen=1`)).rejects.toThrow('permission denied');
    await expect(as('anon', `select public.hit_rate_limit('x',1,1)`)).rejects.toThrow('permission denied');
  });
  it('akaun tanpa peranan dan terapis tidak melihat tempahan; terapis hanya jadual sendiri', async () => {
    const x = await book(), y = await book({ time_min: 720 }); await confirm('ops', x, at(D, 600), 90, A); await confirm('ops', y, at(D, 720), 90, C);
    for (const w of ['ther', 'nobody'] as const) { expect(await as(w, 'select * from public.bookings')).toEqual([]); await expect(confirm(w, { id: y.id, version: 2 }, at(D, 720), 90, C)).rejects.toThrow('FORBIDDEN'); expect(await as(w, `update public.variants set price_sen=1 returning id`)).toEqual([]); }
    const s = await as<any>('ther', 'select * from public.my_schedule($1,$2)', [D, D]); expect(s).toHaveLength(1); expect(s[0].ref).toBe(x.ref); expect(s[0].customer_first_name).toBe('Pelanggan'); expect(Object.keys(s[0])).not.toContain('phone'); expect(await as('nobody', 'select * from public.my_schedule($1,$2)', [D, D])).toEqual([]);
  });
  it('admin operasi tidak boleh mengubah harga atau akses; tiada siapa boleh menulis tempahan terus', async () => {
    expect(await as('ops', `update public.variants set price_sen=1 returning id`)).toEqual([]); expect(await as('ops', `update public.profiles set role='owner' where user_id=$1 returning user_id`, [U.ops])).toEqual([]);
    await expect(as('ops', `insert into public.services(id,category_id,name_ms,name_en) values ('Z','A','x','x')`)).rejects.toThrow('row-level security'); await book(); await expect(as('owner', `update public.bookings set total_sen=1`)).rejects.toThrow('permission denied');
    // Pemilik lain dalam pangkalan data setempat (contohnya daripada owner:create) dinyahaktifkan seketika, kemudian dipulihkan
    const others = (await as<{ user_id: string }>('root', `update public.profiles set active=false where role='owner' and active and user_id<>$1 returning user_id`, [U.owner])).map(o => o.user_id);
    try { await expect(as('owner', `update public.profiles set active=false where user_id=$1`, [U.owner])).rejects.toThrow('LAST_OWNER'); } finally { await as('root', `update public.profiles set active=true where user_id = any($1)`, [others]); }
  });
  it('pengguna dinyahaktifkan hilang akses serta-merta', async () => { await book(); await as('owner', `update public.profiles set active=false where user_id=$1`, [U.ops]); expect(await as('ops', 'select * from public.bookings')).toEqual([]); });
  it('templat WhatsApp menolak pemegang tempat sensitif', async () => { await expect(as('owner', `update public.wa_templates set body_ms='[rawatan]' where key='pending'`)).rejects.toThrow('check'); });
  it('bayaran berasingan daripada nilai; pemadaman data oleh pemilik sahaja', async () => {
    const b = await book(); await as('ops', `select public.record_payment($1,5000,'Tunai')`, [b.id]); expect((await get(b.id)).total_sen).toBe(15000); await expect(as('ops', `select public.record_payment($1,-6000,'Tunai')`, [b.id])).rejects.toThrow('INVALID_INPUT');
    await as('ops', `select public.set_booking_status($1,1,'cancelled','')`, [b.id]); await expect(as('ops', 'select public.anonymise_booking($1)', [b.id])).rejects.toThrow('FORBIDDEN'); await as('owner', 'select public.anonymise_booking($1)', [b.id]); const r = await get(b.id); expect([r.customer_name, r.phone, r.note]).toEqual(['Dipadam', '', '']);
  });
  it('walk-in oleh kakitangan sahaja; selesai hanya selepas masa mula', async () => {
    await expect(as('ther', 'select public.create_walkin($1)', [input()])).rejects.toThrow('FORBIDDEN'); const [w] = await as<any>('ops', 'select public.create_walkin($1) r', [input()]); await confirm('ops', { id: w.r.id, version: 1 }, at(D, 600), 90, A);
    await expect(as('ops', `select public.set_booking_status($1,2,'completed','')`, [w.r.id])).rejects.toThrow('NOT_STARTED');
  });
});
void randomUUID;

// Enjin demo: meniru peraturan fungsi SQL di dalam pelayar dengan DATA REKAAN. Tidak digunakan dalam produksi.
import type { AdminConfig, Availability, Booking, BookingInput, BookingItem, Catalog, MyJob, Role, Status, SubmitResult, Therapist } from '../lib/types';
import * as seed from '../data/seed';
import { addDays, klDate, klMin, toIso, weekday } from '../lib/format';

export class DemoError extends Error { constructor(public code: string, public detail = '') { super(code); } }
const A = '00000000-0000-4000-8000-000000000001', B = '00000000-0000-4000-8000-000000000002', C = '00000000-0000-4000-8000-000000000003';
export interface DB extends Omit<AdminConfig, 'me'> { bookings: (Booking & { key: string })[] }
const uid = () => crypto.randomUUID();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function freshConfig(): DB {
  const th: Therapist[] = [['Terapis Contoh A', 'male', A], ['Terapis Contoh B', 'female', B], ['Terapis Contoh C', 'male', C]].map(([n, g, id]) => ({ id, display_name: n, gender: g as 'male', active: true, public: true, user_id: id === A ? 'demo-therapist' : null }));
  const sv = seed.services.filter(s => s.kind === 'service'), inCat = (cs: string) => sv.filter(s => cs.includes(s.category_id)).map(s => s.id);
  return clone({
    categories: seed.categories, services: seed.services, variants: seed.variants, achievements: seed.achievements, wa_templates: seed.waTemplates,
    settings: { ...seed.settings, schedule_enabled: true }, closed_dates: [{ date: addDays(klDate(), 12), label_ms: 'Cuti contoh', label_en: 'Sample holiday' }],
    addon_rules: [{ service_id: 'G02', addon_id: 'G03', state: 'allowed' as const }, { service_id: 'G05', addon_id: 'G03', state: 'blocked' as const }],
    therapists: th, therapist_skills: [...[A, B, C].flatMap(t => inCat('ABE').map(s => ({ therapist_id: t, service_id: s }))), ...inCat('CG').map(s => ({ therapist_id: A, service_id: s })), ...inCat('DF').map(s => ({ therapist_id: B, service_id: s }))],
    shifts: th.flatMap(t => [0, 1, 2, 3, 4, 5, 6].map(d => ({ id: `${t.id}-${d}`, therapist_id: t.id, weekday: d, start_min: 540, end_min: 1320, break_start: t.id === B ? 780 : null, break_end: t.id === B ? 840 : null }))),
    time_off: [], rooms: [],
    profiles: [{ user_id: 'demo-owner', full_name: 'Pemilik Contoh', email: 'pemilik@contoh.test', role: 'owner' as Role, active: true }, { user_id: 'demo-ops', full_name: 'Admin Contoh', email: 'admin@contoh.test', role: 'ops' as Role, active: true }, { user_id: 'demo-therapist', full_name: 'Terapis Contoh A', email: 'terapis@contoh.test', role: 'therapist' as Role, active: true }],
    bookings: [],
  });
}

export class DemoEngine {
  actor = 'Pelanggan (laman web)';
  constructor(public db: DB, private onChange: () => void = () => {}) {}
  private svc = (id: string) => this.db.services.find(s => s.id === id)!;
  hoursIssues(startIso: string, block: number, allowPast = false) {
    const { settings: s, closed_dates } = this.db, m = klMin(startIso), r: string[] = [];
    if (Date.parse(startIso) < Date.now() && !allowPast) r.push('PAST');
    if (closed_dates.some(c => c.date === klDate(startIso))) r.push('CLOSED_DAY');
    if (m < s.open_min || m + Math.max(block, 1) > s.close_min) r.push('OUTSIDE_HOURS');
    return r;
  }
  private overlap = (pick: (b: Booking) => boolean, s: number, e: number, ignore: string | null) => this.db.bookings.some(b => ['confirmed', 'completed'].includes(b.status) && b.id !== ignore && pick(b) && Date.parse(b.start_at!) < e && Date.parse(b.block_until!) > s);
  freeRoom = (s: number, e: number, ignore: string | null) => this.db.rooms.filter(r => r.active).find(r => !this.overlap(b => b.room_id === r.id, s, e, ignore))?.id ?? null;
  slotIssues(startIso: string, dur: number, service: string, th: string, room: string | null, ignore: string | null, allowPast = false) {
    const { db } = this, blk = dur + db.settings.buffer_min, s = Date.parse(startIso), e = s + blk * 60e3, m = klMin(startIso), m2 = m + blk, r = this.hoursIssues(startIso, blk, allowPast);
    if (!db.therapists.some(t => t.id === th && t.active)) return [...r, 'THERAPIST_INACTIVE'];
    if (!db.therapist_skills.some(k => k.therapist_id === th && k.service_id === service)) r.push('NO_SKILL');
    let ok = false, brk = false;
    for (const x of db.shifts.filter(x => x.therapist_id === th && x.weekday === weekday(klDate(startIso)))) if (m >= x.start_min && m2 <= x.end_min) { if (x.break_start !== null && m < x.break_end! && m2 > x.break_start) brk = true; else ok = true; }
    if (!ok) r.push(brk ? 'ON_BREAK' : 'OFF_SHIFT');
    if (db.time_off.some(o => o.therapist_id === th && Date.parse(o.starts_at) < e && Date.parse(o.ends_at) > s)) r.push('ON_LEAVE');
    if (this.overlap(b => b.therapist_id === th, s, e, ignore)) r.push('THERAPIST_BUSY');
    if (room ? this.overlap(b => b.room_id === room, s, e, ignore) : db.rooms.some(x => x.active) && !this.freeRoom(s, e, ignore)) r.push('ROOM_BUSY');
    return r;
  }
  private eligible = (service: string, pref: string, th: string | null) => this.db.therapists.filter(t => t.active && (pref === 'any' || t.gender === pref) && (!th || t.id === th) && this.db.therapist_skills.some(k => k.therapist_id === t.id && k.service_id === service));
  private ready = (service: string, pref: string, th: string | null) => this.db.settings.schedule_enabled && this.eligible(service, pref, th).some(t => this.db.shifts.some(s => s.therapist_id === t.id));
  availability(variant: string, date: string, pref: string, th: string | null): Availability {
    const { settings: s, closed_dates } = this.db, v = this.db.variants.find(x => x.id === variant && x.active)!, c = closed_dates.find(x => x.date === date);
    if (c) return { mode: 'closed', label_ms: c.label_ms, label_en: c.label_en };
    const ready = v.duration_min !== null && this.ready(v.service_id, pref, th), times: number[] = [];
    for (let m = s.open_min; m < s.close_min; m += s.slot_step_min) {
      const at = toIso(date, m);
      if (this.hoursIssues(at, v.duration_min === null ? 0 : v.duration_min + s.buffer_min).length) continue;
      if (ready && !this.eligible(v.service_id, pref, th).some(t => !this.slotIssues(at, v.duration_min!, v.service_id, t.id, null, null).length)) continue;
      times.push(m);
    }
    return ready ? { mode: 'slots', duration_min: v.duration_min!, times } : { mode: 'preferred', duration_min: v.duration_min, times };
  }
  private log = (b: Booking, action: string, detail: Record<string, unknown> = {}) => b.events.push({ id: uid(), at: new Date().toISOString(), actor_name: this.actor, action, detail });
  create(p: BookingInput, source: 'web' | 'walk_in' = 'web'): SubmitResult & { id?: string } {
    const { db } = this, ex = db.bookings.find(b => b.key === p.idempotency_key);
    if (ex) return { ok: true, id: ex.id, ref: ex.ref, total_sen: ex.list_total_sen, mode: ex.mode };
    const v = db.variants.find(x => x.id === p.variant_id && x.active), s = v && this.svc(v.service_id);
    if (!v || !s?.active || s.kind !== 'service') return { ok: false, code: 'SERVICE_UNAVAILABLE' };
    const item = (vid: string, qty: number, addon: boolean): BookingItem => { const x = db.variants.find(y => y.id === vid)!, y = this.svc(x.service_id); return { service_id: y.id, variant_id: vid, name_ms: y.name_ms, name_en: y.name_en, variant_ms: x.name_ms, variant_en: x.name_en, qty, unit_price_sen: x.price_sen, duration_min: addon ? null : x.duration_min, is_addon: addon, needs_check: addon && db.addon_rules.find(r => r.service_id === s.id && r.addon_id === y.id)?.state !== 'allowed' }; };
    for (const a of p.addons) { const x = db.variants.find(y => y.id === a.variant_id), y = x && this.svc(x.service_id); if (!y || y.kind !== 'addon' || y.category_id !== s.category_id || a.qty < 1 || a.qty > y.max_qty || db.addon_rules.some(r => r.service_id === s.id && r.addon_id === y.id && r.state === 'blocked')) return { ok: false, code: 'ADDON_NOT_ALLOWED' }; }
    const items = [item(v.id, 1, false), ...p.addons.map(a => item(a.variant_id, a.qty, true))], total = items.reduce((n, i) => n + i.qty * i.unit_price_sen, 0);
    if (source === 'web' && p.expected_total_sen !== total) return { ok: false, code: 'PRICE_CHANGED', total_sen: total };
    const at = toIso(p.date, p.time_min), iss = this.hoursIssues(at, v.duration_min === null ? 0 : v.duration_min + db.settings.buffer_min, source === 'walk_in');
    if (iss.length) return { ok: false, code: iss[0] };
    const slot = v.duration_min !== null && this.ready(s.id, p.therapist_pref, p.therapist_id);
    if (slot && source === 'web' && !this.eligible(s.id, p.therapist_pref, p.therapist_id).some(t => !this.slotIssues(at, v.duration_min!, s.id, t.id, null, null).length)) return { ok: false, code: 'SLOT_UNAVAILABLE' };
    const abc = '23456789ABCDEFGHJKMNPQRSTVWXYZ', ref = 'DEMO-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), n => abc[n % 30]).join('');
    const b: Booking & { key: string } = { key: p.idempotency_key, id: uid(), ref, version: 1, status: 'pending', source, mode: slot ? 'slot' : 'preferred', lang: p.lang, created_at: new Date().toISOString(), customer_name: p.name, phone: p.phone, gender: p.gender, note: p.note, is_guardian: s.guardian, therapist_pref: p.therapist_pref, requested_therapist_id: p.therapist_id, requested_start: at, therapist_id: null, room_id: null, start_at: null, duration_min: v.duration_min, block_until: null, alt_start: null, alt_therapist_id: null, list_total_sen: total, total_sen: total, items, payments: [], events: [] };
    this.log(b, 'created', { source, mode: b.mode }); db.bookings.unshift(b); this.onChange();
    return { ok: true, id: b.id, ref, total_sen: total, mode: b.mode };
  }
  private take(id: string, version: number) { const b = this.db.bookings.find(x => x.id === id); if (!b) throw new DemoError('NOT_FOUND'); if (b.version !== version) throw new DemoError('STALE'); return b; }
  private touch(b: Booking) { b.version++; this.onChange(); }
  private past = (b: Booking, start: string) => b.source === 'walk_in' && Date.parse(start) > Date.now() - 864e5;
  check(id: string, start: string, dur: number, room: string | null) { const b = this.db.bookings.find(x => x.id === id)!; return this.db.therapists.filter(t => t.active).map(t => ({ therapist_id: t.id, issues: this.slotIssues(start, dur, b.items[0].service_id, t.id, room, id, this.past(b, start)) })); }
  confirm(id: string, version: number, start: string, dur: number | null, th: string | null, room: string | null, agreed: boolean) {
    const b = this.take(id, version), svc = b.items[0].service_id, past = this.past(b, start);
    if (!['pending', 'alt_proposed', 'confirmed'].includes(b.status)) throw new DemoError('BAD_STATUS');
    if (!dur || dur < 5 || dur > 720) throw new DemoError('DURATION_REQUIRED');
    if (!th) th = this.eligible(svc, b.therapist_pref, b.requested_therapist_id).find(t => !this.slotIssues(start, dur, svc, t.id, room, id, past).length)?.id ?? null;
    if (!th) throw new DemoError('SLOT_CONFLICT', 'NO_THERAPIST');
    const iss = this.slotIssues(start, dur, svc, th, room, id, past); if (iss.length) throw new DemoError('SLOT_CONFLICT', iss.join(','));
    const cur = b.start_at ?? b.requested_start, moved = Date.parse(cur) !== Date.parse(start), g = this.db.therapists.find(t => t.id === th)!.gender;
    if (!agreed && (moved || (b.status === 'confirmed' && th !== b.therapist_id) || (b.requested_therapist_id && th !== b.requested_therapist_id && th !== b.therapist_id) || (b.therapist_pref !== 'any' && g !== b.therapist_pref))) throw new DemoError('AGREEMENT_REQUIRED');
    const act = b.status === 'confirmed' ? (moved ? 'rescheduled' : 'updated') : 'confirmed', end = Date.parse(start) + (dur + this.db.settings.buffer_min) * 60e3;
    this.log(b, act, { from_start: cur, to_start: start, customer_agreed: agreed });
    Object.assign(b, { status: 'confirmed', start_at: start, duration_min: dur, therapist_id: th, room_id: room ?? this.freeRoom(Date.parse(start), end, id), block_until: new Date(end).toISOString(), alt_start: null, alt_therapist_id: null }); this.touch(b);
  }
  propose(id: string, version: number, start: string, th: string | null) {
    const b = this.take(id, version), iss = b.duration_min && th ? this.slotIssues(start, b.duration_min, b.items[0].service_id, th, null, id) : this.hoursIssues(start, b.duration_min ?? 0);
    if (iss.length) throw new DemoError('SLOT_CONFLICT', iss.join(',')); if (b.status !== 'confirmed') b.status = 'alt_proposed'; b.alt_start = start; b.alt_therapist_id = th; this.log(b, 'alt_proposed', { to_start: start }); this.touch(b);
  }
  setStatus(id: string, version: number, st: Status, reason: string) {
    const b = this.take(id, version); if (!((st === 'cancelled' && ['pending', 'alt_proposed', 'confirmed'].includes(b.status)) || (['completed', 'no_show'].includes(st) && b.status === 'confirmed'))) throw new DemoError('BAD_STATUS');
    if (st !== 'cancelled' && Date.parse(b.start_at!) > Date.now()) throw new DemoError('NOT_STARTED'); this.log(b, st, { from_status: b.status, reason }); b.status = st; this.touch(b);
  }
  setPrice(id: string, version: number, total: number, reason: string, agreed: boolean) { const b = this.take(id, version); if (!(total >= 0) || reason.trim().length < 3) throw new DemoError('INVALID_INPUT'); if (!agreed) throw new DemoError('AGREEMENT_REQUIRED'); this.log(b, 'price_changed', { from_sen: b.total_sen, to_sen: total, reason, customer_agreed: true }); b.total_sen = total; this.touch(b); }
  pay(id: string, amount: number, method: string) { const b = this.db.bookings.find(x => x.id === id)!; if (!amount || b.payments.reduce((n, p) => n + p.amount_sen, 0) + amount < 0) throw new DemoError('INVALID_INPUT'); b.payments.push({ id: uid(), amount_sen: amount, method, received_at: new Date().toISOString(), recorded_by_name: this.actor }); this.log(b, 'payment', { amount_sen: amount, method }); this.onChange(); }
  jobs(th: string, from: string, to: string): MyJob[] { return this.db.bookings.filter(b => b.therapist_id === th && ['confirmed', 'completed', 'no_show'].includes(b.status) && klDate(b.start_at!) >= from && klDate(b.start_at!) <= to).sort((a, b) => a.start_at!.localeCompare(b.start_at!)).map(b => ({ ref: b.ref, start_at: b.start_at!, duration_min: b.duration_min!, customer_first_name: b.customer_name.split(' ')[0], services_ms: b.items.map(i => i.name_ms).join(' + '), room: null, status: b.status })); }
  catalog(): Catalog {
    const d = this.db; return clone({ categories: d.categories, services: d.services.filter(s => s.active), variants: d.variants.filter(v => v.active), addon_rules: d.addon_rules, achievements: d.achievements.filter(a => a.active), settings: d.settings, closed_dates: d.closed_dates, therapists: d.therapists.filter(t => t.active && t.public).map(t => ({ id: t.id, display_name: t.display_name, gender: t.gender, services: d.therapist_skills.filter(k => k.therapist_id === t.id).map(k => k.service_id) })) });
  }
}

export function seedBookings(e: DemoEngine) {
  const d = klDate(), mk = (n: string, variant: string, date: string, time: number, pref: 'any' | 'male' | 'female', extra: Partial<BookingInput> = {}) => { const v = e.db.variants.find(x => x.id === variant)!; const r = e.create({ idempotency_key: uid(), variant_id: variant, addons: [], therapist_pref: pref, therapist_id: null, date, time_min: time, name: n, phone: '+60100000000', gender: 'undisclosed', note: '', consent: true, lang: 'ms', expected_total_sen: v.price_sen, ...extra }); return r.ok ? r.id! : ''; };
  const ok = (id: string, date: string, time: number, dur: number, th: string) => { if (!id) return; e.actor = 'Admin Contoh'; e.confirm(id, 1, toIso(date, time), dur, th, null, true); e.actor = 'Pelanggan (laman web)'; };
  const t1 = addDays(d, 1), t2 = addDays(d, 2);
  ok(mk('Contoh Aisyah', 'B05-0', t1, 600, 'female'), t1, 600, 90, B); ok(mk('Contoh Badrul', 'A01-0', t1, 660, 'male'), t1, 660, 60, A); ok(mk('Contoh Chong', 'B06-0', t1, 840, 'any'), t1, 840, 150, C); ok(mk('Contoh Devi', 'A02-0', t2, 960, 'female'), t2, 960, 90, B);
  mk('Contoh Farid', 'B05-0', t1, 660, 'male', { note: 'Datang selepas kerja.' }); mk('Contoh Grace', 'F04-4', t2, 720, 'female', { lang: 'en' }); mk('Contoh Hamid', 'G02-0', t2, 1200, 'any', { addons: [{ variant_id: 'G03-0', qty: 2 }], expected_total_sen: 14000 });
}

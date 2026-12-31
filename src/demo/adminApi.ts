// Penyesuai panel admin untuk demo: tindakan yang sama seperti /api/admin, tetapi pada data rekaan dalam memori.
import type { AdminApi } from '../components/admin/kit';
import { ApiError } from '../components/admin/kit';
import type { Booking, BookingInput, Role, Status } from '../lib/types';
import { klDate, klMin } from '../lib/format';
import { DemoError, type DemoEngine } from './engine';

type Row = Record<string, any>;
const PK: Record<string, string[]> = { settings: [], categories: ['id'], services: ['id'], variants: ['id'], addon_rules: ['service_id', 'addon_id'], achievements: ['id'], wa_templates: ['key'], closed_dates: ['date'], therapists: ['id'], shifts: ['id'], time_off: ['id'], rooms: ['id'] };
const OPS = ['closed_dates', 'therapists', 'shifts', 'time_off', 'rooms'];
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function run(e: DemoEngine, role: Role, action: string, a: Row, changed: () => void): unknown {
  const db = e.db as unknown as Record<string, Row[]> & DemoEngine['db'], me = db.profiles.find(p => p.role === role && p.user_id === `demo-${role}`)!, deny = (): never => { throw new DemoError('FORBIDDEN'); };
  if (role === 'therapist' && !['load', 'jobs'].includes(action)) deny();
  const find = () => db.bookings.find(b => b.id === a.id) ?? (() => { throw new DemoError('NOT_FOUND'); })();
  switch (action) {
    case 'load': { if (role === 'therapist') return { me }; const { bookings: _b, ...c } = e.db; return { ...c, me }; }
    case 'jobs': { const t = db.therapists.find(x => x.user_id === me.user_id); return t ? e.jobs(t.id, a.from, a.to) : []; }
    case 'bookings': {
      const q = String(a.q ?? '').trim().toLowerCase(), dg = q.replace(/\D/g, '').replace(/^0/, ''), on = (b: Booking) => klDate(b.start_at ?? b.requested_start), st = a.status ? ([] as string[]).concat(a.status) : null;
      return db.bookings.filter(b => (!a.id || b.id === a.id) && (!st || st.includes(b.status)) && (!a.from || !a.to || (on(b) >= a.from && on(b) <= a.to)) && (!a.therapist || (b.therapist_id ?? b.requested_therapist_id) === a.therapist) && (!q || b.ref.toLowerCase().includes(q) || b.customer_name.toLowerCase().includes(q) || (dg.length >= 4 && b.phone.includes(dg)))).sort((x, y) => y.created_at.localeCompare(x.created_at));
    }
    case 'check': return e.check(a.id, a.start, a.duration, a.room ?? null);
    case 'confirm': e.confirm(a.id, a.version, a.start, a.duration, a.therapist ?? null, a.room ?? null, !!a.agreed); return true;
    case 'propose': e.propose(a.id, a.version, a.start, a.therapist ?? null); return true;
    case 'status': e.setStatus(a.id, a.version, a.status as Status, a.reason ?? ''); return true;
    case 'price': e.setPrice(a.id, a.version, a.total, a.reason ?? '', !!a.agreed); return true;
    case 'pay': e.pay(a.id, a.amount, a.method); return true;
    case 'walkin': { const r = e.create({ ...a.input, expected_total_sen: 0 } as BookingInput, 'walk_in'); if (!r.ok) throw new DemoError(r.code); return { id: r.id }; }
    case 'anonymise': { if (role !== 'owner') deny(); const b = find(); if (!['completed', 'no_show', 'cancelled'].includes(b.status)) throw new DemoError('BAD_STATUS'); Object.assign(b, { customer_name: 'Dipadam', phone: '', gender: 'undisclosed', note: '', version: b.version + 1 }); changed(); return true; }
    case 'purge': if (role !== 'owner') deny(); return 0;
    case 'save': {
      const pk = PK[a.table], r = a.row as Row; if (!pk) throw new DemoError('INVALID_INPUT'); if (role !== 'owner' && !OPS.includes(a.table)) deny();
      if ((a.table === 'variants' && !(r.price_sen >= 0)) || (a.table === 'shifts' && r.end_min <= r.start_min) || (a.table === 'time_off' && r.ends_at <= r.starts_at) || (a.table === 'settings' && r.close_min <= r.open_min)) throw new DemoError('INVALID_INPUT');
      if (a.table === 'settings') Object.assign(db.settings, r); else { const l = db[a.table], x = l.find(y => pk.every(k => y[k] === r[k])); if (x) Object.assign(x, r); else l.push({ ...r }); }
      changed(); return true;
    }
    case 'remove': {
      const pk = PK[a.table]; if (!pk?.length) throw new DemoError('INVALID_INPUT'); if (role !== 'owner' && !OPS.includes(a.table)) deny();
      if (a.table === 'rooms' && db.bookings.some(b => b.room_id === a.key.id)) throw new DemoError('IN_USE');
      db[a.table].splice(0, Infinity, ...db[a.table].filter(y => !pk.every(k => y[k] === a.key[k]))); changed(); return true;
    }
    case 'skills': db.therapist_skills = [...db.therapist_skills.filter(k => k.therapist_id !== a.therapist), ...(a.services as string[]).map(s => ({ therapist_id: a.therapist as string, service_id: s }))]; changed(); return true;
    case 'user.update': { if (role !== 'owner') deny(); const p = db.profiles.find(x => x.user_id === a.user_id)!; if (p.role === 'owner' && p.active && (a.role !== 'owner' || !a.active) && db.profiles.filter(x => x.role === 'owner' && x.active).length === 1) throw new DemoError('LAST_OWNER'); Object.assign(p, { full_name: a.full_name, role: a.role, active: !!a.active }); changed(); return true; }
    default: throw new DemoError('FORBIDDEN');
  }
}
export const demoAdminApi = (e: DemoEngine, role: Role, asset: (p: string) => string, changed: () => void): AdminApi => ({
  demo: true, asset,
  async call(action, args = {}) {
    await new Promise(r => setTimeout(r, 120));
    const was = e.actor; e.actor = e.db.profiles.find(p => p.user_id === `demo-${role}`)!.full_name;
    try { return copy(run(e, role, action, copy(args), changed) ?? null) as never; } catch (x) { if (x instanceof DemoError) throw new ApiError(x.code, x.detail); throw x; } finally { e.actor = was; }
  },
  upload: f => new Promise((ok, no) => { if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 4e6) return no(new ApiError('BAD_IMAGE')); const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new ApiError('BAD_IMAGE')); r.readAsDataURL(f); }),
});

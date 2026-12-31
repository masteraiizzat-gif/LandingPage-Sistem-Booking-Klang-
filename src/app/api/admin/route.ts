import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { allow, configured, json, readJson, sameOrigin, service, userClient } from '../../../lib/server/db';
import { bookingSchema } from '../../../lib/input';
import { toIso } from '../../../lib/format';

type Args = Record<string, any>;
class Fail extends Error { constructor(public code: string, public detail = '', public status = 400) { super(code); } }
const CODES = ['FORBIDDEN', 'NOT_FOUND', 'STALE', 'BAD_STATUS', 'DURATION_REQUIRED', 'SLOT_CONFLICT', 'AGREEMENT_REQUIRED', 'NOT_STARTED', 'INVALID_INPUT', 'LAST_OWNER', 'CLOSED_DAY', 'OUTSIDE_HOURS', 'DATE_OUT_OF_RANGE', 'ADDON_NOT_ALLOWED', 'SERVICE_UNAVAILABLE', 'THERAPIST_UNAVAILABLE'];
const un = <T,>({ data, error }: { data: T; error: { message: string; details?: string | null; code?: string } | null }): NonNullable<T> => {
  if (error) {
    if (CODES.includes(error.message)) throw new Fail(error.message, error.details ?? '', 409);
    if (error.code === '42501') throw new Fail('FORBIDDEN', '', 403);
    if (['23503', '23505', '23514', '22P02', '22003', '23502', '22007', '22008'].includes(error.code ?? '')) throw new Fail(error.code === '23503' ? 'IN_USE' : 'INVALID_INPUT');
    console.error('admin', error.code); throw new Fail('SERVER', '', 500);
  }
  return data as NonNullable<T>;
};
// Jadual yang boleh disunting melalui save/remove. RLS menentukan siapa yang dibenarkan.
const TABLES: Record<string, { pk: string[]; cols: string[] }> = {
  settings: { pk: ['id'], cols: ['id', 'open_min', 'close_min', 'slot_step_min', 'buffer_min', 'horizon_days', 'schedule_enabled', 'retention_months', 'hero_image', 'about_image'] },
  categories: { pk: ['id'], cols: ['id', 'sort', 'name_ms', 'name_en', 'note_ms', 'note_en', 'sensitive'] },
  services: { pk: ['id'], cols: ['id', 'category_id', 'sort', 'name_ms', 'name_en', 'desc_ms', 'desc_en', 'kind', 'audience', 'guardian', 'featured', 'active', 'image_url', 'max_qty'] },
  variants: { pk: ['id'], cols: ['id', 'service_id', 'sort', 'name_ms', 'name_en', 'price_sen', 'duration_min', 'active'] },
  addon_rules: { pk: ['service_id', 'addon_id'], cols: ['service_id', 'addon_id', 'state'] },
  achievements: { pk: ['id'], cols: ['id', 'year', 'sort', 'award', 'event', 'place', 'highlight', 'active'] },
  wa_templates: { pk: ['key'], cols: ['key', 'body_ms', 'body_en'] },
  closed_dates: { pk: ['date'], cols: ['date', 'label_ms', 'label_en'] },
  therapists: { pk: ['id'], cols: ['id', 'display_name', 'gender', 'active', 'public', 'user_id'] },
  shifts: { pk: ['id'], cols: ['id', 'therapist_id', 'weekday', 'start_min', 'end_min', 'break_start', 'break_end'] },
  time_off: { pk: ['id'], cols: ['id', 'therapist_id', 'starts_at', 'ends_at', 'reason'] },
  rooms: { pk: ['id'], cols: ['id', 'name', 'active'] },
};
const refresh = () => { for (const p of ['/', '/en']) revalidatePath(p); };
const imageOk = (u: unknown) => u == null || (typeof u === 'string' && u.startsWith(`${process.env.SUPABASE_URL}/storage/v1/object/public/site/`));

async function run(db: SupabaseClient, me: { user_id: string; full_name: string; role: string }, action: string, a: Args): Promise<unknown> {
  const owner = () => { if (me.role !== 'owner') throw new Fail('FORBIDDEN', '', 403); };
  switch (action) {
    case 'load': {
      const staff = me.role !== 'therapist'; if (!staff) return { me };
      const names = ['categories', 'services', 'variants', 'addon_rules', 'achievements', 'closed_dates', 'therapists', 'therapist_skills', 'shifts', 'time_off', 'rooms', 'wa_templates', 'profiles'] as const;
      const rows = await Promise.all(names.map(async n => un(await db.from(n).select('*').order(({ categories: 'sort', services: 'sort', variants: 'sort', achievements: 'sort', closed_dates: 'date', therapists: 'display_name', shifts: 'weekday', time_off: 'starts_at', rooms: 'name', wa_templates: 'key', profiles: 'full_name' } as Record<string, string>)[n] ?? 'service_id'))));
      return { me, settings: un(await db.from('settings').select('*').single()), ...Object.fromEntries(names.map((n, i) => [n, rows[i]])) };
    }
    case 'bookings': {
      let q = db.from('bookings').select('id,ref,version,status,source,mode,lang,created_at,customer_name,phone,gender,note,is_guardian,therapist_pref,requested_therapist_id,requested_start,therapist_id,room_id,start_at,duration_min,block_until,alt_start,alt_therapist_id,list_total_sen,total_sen,items:booking_items(*),payments(*),events:booking_events(*)').order('created_at', { ascending: false }).limit(500);
      if (a.id) q = q.eq('id', a.id);
      if (a.status) q = q.in('status', [].concat(a.status));
      if (a.from && a.to && /^\d{4}-\d\d-\d\d$/.test(a.from) && /^\d{4}-\d\d-\d\d$/.test(a.to)) { const f = toIso(a.from, 0), t = toIso(a.to, 1440); q = q.or(`and(start_at.gte.${f},start_at.lt.${t}),and(start_at.is.null,requested_start.gte.${f},requested_start.lt.${t})`); }
      if (a.therapist && /^[0-9a-f-]{36}$/.test(a.therapist)) q = q.or(`therapist_id.eq.${a.therapist},and(therapist_id.is.null,requested_therapist_id.eq.${a.therapist})`);
      const s = String(a.q ?? '').replace(/[^\p{L}\p{N}\s+\-@']/gu, '').trim().slice(0, 60);
      if (s) { const digits = s.replace(/\D/g, '').replace(/^0/, ''); q = q.or([`ref.ilike."%${s}%"`, `customer_name.ilike."%${s}%"`, ...(digits.length >= 4 ? [`phone.ilike."%${digits}%"`] : [])].join(',')); }
      return un(await q);
    }
    case 'check': return un(await db.rpc('check_slot', { p_id: a.id, p_start: a.start, p_duration: a.duration, p_room: a.room ?? null }));
    case 'confirm': un(await db.rpc('confirm_booking', { p_id: a.id, p_version: a.version, p_start: a.start, p_duration: a.duration, p_therapist: a.therapist ?? null, p_room: a.room ?? null, p_agreed: !!a.agreed })); return true;
    case 'propose': un(await db.rpc('propose_alternative', { p_id: a.id, p_version: a.version, p_start: a.start, p_therapist: a.therapist ?? null })); return true;
    case 'status': un(await db.rpc('set_booking_status', { p_id: a.id, p_version: a.version, p_status: a.status, p_reason: a.reason ?? '' })); return true;
    case 'price': un(await db.rpc('set_booking_price', { p_id: a.id, p_version: a.version, p_total: a.total, p_reason: a.reason, p_agreed: !!a.agreed })); return true;
    case 'pay': un(await db.rpc('record_payment', { p_id: a.id, p_amount: a.amount, p_method: a.method })); return true;
    case 'walkin': { const p = bookingSchema.omit({ consent: true, expected_total_sen: true }).safeParse(a.input); if (!p.success) throw new Fail('INVALID_INPUT'); return un(await db.rpc('create_walkin', { p: { ...p.data, consent: !!a.input.consent } })); }
    case 'jobs': return un(await db.rpc('my_schedule', { p_from: a.from, p_to: a.to }));
    case 'anonymise': un(await db.rpc('anonymise_booking', { p_id: a.id })); return true;
    case 'purge': return (await db.rpc('purge_expired')).data ?? 0;
    case 'save': {
      const d = TABLES[a.table]; if (!d || typeof a.row !== 'object') throw new Fail('INVALID_INPUT');
      const row = Object.fromEntries(d.cols.filter(c => c in a.row).map(c => [c, a.row[c]])); if (!['image_url', 'hero_image', 'about_image'].every(k => imageOk(row[k]))) throw new Fail('INVALID_INPUT');
      const q = a.table === 'settings' ? db.from('settings').update(row).eq('id', 1).select() : db.from(a.table).upsert(row, { onConflict: d.pk.join(',') }).select();
      const r = un(await q) as unknown[]; if (!r.length) throw new Fail('FORBIDDEN', '', 403); refresh(); return true;
    }
    case 'remove': {
      const d = TABLES[a.table]; if (!d || a.table === 'settings' || a.table === 'wa_templates') throw new Fail('INVALID_INPUT');
      let q = db.from(a.table).delete(); for (const k of d.pk) { if (typeof a.key?.[k] !== 'string') throw new Fail('INVALID_INPUT'); q = q.eq(k, a.key[k]); }
      if (!(un(await q.select()) as unknown[]).length) throw new Fail('FORBIDDEN', '', 403); refresh(); return true;
    }
    case 'skills': {
      const want: string[] = Array.isArray(a.services) ? a.services.map(String) : [];
      if (want.length) un(await db.from('therapist_skills').upsert(want.map(s => ({ therapist_id: a.therapist, service_id: s })), { onConflict: 'therapist_id,service_id' }).select());
      const have = un(await db.from('therapist_skills').select('service_id').eq('therapist_id', a.therapist)) as { service_id: string }[], drop = have.map(h => h.service_id).filter(s => !want.includes(s));
      if (drop.length) un(await db.from('therapist_skills').delete().eq('therapist_id', a.therapist).in('service_id', drop).select()); return true;
    }
    case 'user.create': {
      owner(); if (!/^\S+@\S+\.\S+$/.test(a.email ?? '') || String(a.password ?? '').length < 10 || !['owner', 'ops', 'therapist'].includes(a.role) || !String(a.full_name ?? '').trim()) throw new Fail('INVALID_INPUT');
      const s = service(), { data, error } = await s.auth.admin.createUser({ email: a.email, password: a.password, email_confirm: true }); if (error || !data.user) throw new Fail(error?.code === 'email_exists' ? 'EMAIL_EXISTS' : 'INVALID_INPUT');
      const ins = await s.from('profiles').insert({ user_id: data.user.id, full_name: String(a.full_name).trim(), email: a.email, role: a.role }); if (ins.error) { await s.auth.admin.deleteUser(data.user.id); throw new Fail('SERVER', '', 500); } return true;
    }
    case 'user.update': { const r = un(await db.from('profiles').update({ full_name: a.full_name, role: a.role, active: !!a.active }).eq('user_id', a.user_id).select()) as unknown[]; if (!r.length) throw new Fail('FORBIDDEN', '', 403); return true; }
    case 'user.password': { owner(); if (String(a.password ?? '').length < 10) throw new Fail('INVALID_INPUT'); const { error } = await service().auth.admin.updateUserById(a.user_id, { password: a.password }); if (error) throw new Fail('INVALID_INPUT'); return true; }
    case 'password': { if (String(a.password ?? '').length < 10) throw new Fail('INVALID_INPUT'); const { error } = await db.auth.updateUser({ password: a.password }); if (error) throw new Fail('INVALID_INPUT'); return true; }
    default: throw new Fail('NOT_FOUND', '', 404);
  }
}
export async function POST(req: Request) {
  if (!configured()) return json({ code: 'NOT_CONFIGURED' }, 503);
  if (!sameOrigin(req)) return json({ code: 'FORBIDDEN' }, 403);
  const body = await readJson(req) as { action?: string; args?: Args } | null; if (!body?.action) return json({ code: 'INVALID_INPUT' }, 400);
  const a = body.args ?? {};
  try {
    const db = await userClient();
    if (body.action === 'login') {
      if (!(await allow(req, 'masuk', 10, 900)) || !(await allow(req, 'masuk-emel', 10, 900, String(a.email).toLowerCase()))) return json({ code: 'RATE_LIMITED' }, 429);
      const { data, error } = await db.auth.signInWithPassword({ email: String(a.email ?? ''), password: String(a.password ?? '') }); if (error) return json({ code: 'BAD_LOGIN' }, 401);
      const { data: p } = await db.from('profiles').select('active').eq('user_id', data.user.id).maybeSingle(); if (!p?.active) { await db.auth.signOut({ scope: 'local' }); return json({ code: 'BAD_LOGIN' }, 401); }
      return json({ data: true });
    }
    if (body.action === 'logout') { await db.auth.signOut({ scope: 'local' }); return json({ data: true }); }
    const { data: { user } } = await db.auth.getUser(); if (!user) return json({ code: 'UNAUTHENTICATED' }, 401);
    const { data: me } = await db.from('profiles').select('user_id, full_name, role, active').eq('user_id', user.id).maybeSingle(); if (!me?.active) return json({ code: 'UNAUTHENTICATED' }, 401);
    return json({ data: await run(db, me, body.action, a) });
  } catch (e) { if (e instanceof Fail) return json({ code: e.code, detail: e.detail }, e.status); console.error('admin: ralat dalaman'); return json({ code: 'SERVER' }, 500); }
}

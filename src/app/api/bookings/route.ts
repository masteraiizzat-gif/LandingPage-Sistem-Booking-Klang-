import { allow, configured, json, readJson, sameOrigin, service } from '../../../lib/server/db';
import { bookingSchema } from '../../../lib/input';
const KNOWN = ['PRICE_CHANGED', 'SLOT_UNAVAILABLE', 'CLOSED_DAY', 'OUTSIDE_HOURS', 'PAST', 'DATE_OUT_OF_RANGE', 'THERAPIST_UNAVAILABLE', 'SERVICE_UNAVAILABLE', 'ADDON_NOT_ALLOWED', 'INVALID_INPUT', 'CONSENT_REQUIRED'];
export async function POST(req: Request) {
  if (!configured()) return json({ ok: false, code: 'NOT_CONFIGURED' }, 503);
  if (!sameOrigin(req)) return json({ ok: false, code: 'FORBIDDEN' }, 403);
  const p = bookingSchema.safeParse(await readJson(req, 8000));
  if (!p.success) return json({ ok: false, code: 'INVALID_INPUT' }, 400);
  try {
    const db = service();
    // Cuba semula dengan kunci sama tidak menghabiskan had kadar
    const { data: dup } = await db.from('bookings').select('ref, list_total_sen, mode').eq('idempotency_key', p.data.idempotency_key).maybeSingle();
    if (dup) return json({ ok: true, ref: dup.ref, total_sen: dup.list_total_sen, mode: dup.mode });
    if (!(await allow(req, 'tempah-ip', 10, 3600)) || !(await allow(req, 'tempah-tel', 6, 86400, p.data.phone))) return json({ ok: false, code: 'RATE_LIMITED' }, 429);
    const { data, error } = await db.rpc('create_booking', { p: p.data });
    if (error) { const code = KNOWN.includes(error.message) ? error.message : 'SERVER'; if (code === 'SERVER') console.error('create_booking gagal', error.code); return json({ ok: false, code, ...(code === 'PRICE_CHANGED' ? { total_sen: Number(error.details) } : {}) }, code === 'SERVER' ? 500 : 409); }
    return json(data);
  } catch { console.error('create_booking gagal: sambungan'); return json({ ok: false, code: 'SERVER' }, 500); }
}

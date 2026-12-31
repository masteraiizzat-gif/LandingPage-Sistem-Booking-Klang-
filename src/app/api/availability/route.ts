import { z } from 'zod';
import { anon, configured, json } from '../../../lib/server/db';
const Q = z.object({ variant: z.string().regex(/^[A-Za-z0-9-]{1,40}$/), date: z.iso.date(), pref: z.enum(['any', 'male', 'female']), therapist: z.uuid().optional() });
export async function GET(req: Request) {
  if (!configured()) return json({ code: 'NOT_CONFIGURED' }, 503);
  const q = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams)); if (!q.success) return json({ code: 'INVALID_INPUT' }, 400);
  const { data, error } = await anon().rpc('get_availability', { p_variant: q.data.variant, p_date: q.data.date, p_pref: q.data.pref, p_therapist: q.data.therapist ?? null });
  return error ? json({ code: 'UNAVAILABLE' }, 409) : json(data);
}

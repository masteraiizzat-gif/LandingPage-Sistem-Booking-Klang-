import { z } from 'zod';
import type { CustGender } from './types';
export const COUNTRY_CODES = [['+60', 'Malaysia'], ['+65', 'Singapore'], ['+62', 'Indonesia'], ['+673', 'Brunei'], ['+66', 'Thailand'], ['+63', 'Philippines'], ['+880', 'Bangladesh'], ['+91', 'India'], ['+977', 'Nepal'], ['+86', 'China'], ['+44', 'United Kingdom'], ['+61', 'Australia'], ['+1', 'USA / Canada']] as const;
/** Gabungkan kod negara dan nombor kepada E.164. Pulangkan null jika tidak sah. */
export function toE164(code: string, raw: string): string | null {
  let d = raw.replace(/[\s\-().]/g, '');
  if (/^\+/.test(d)) { if (!d.startsWith(code)) return null; d = d.slice(code.length); }
  else if (code === '+60' && d.startsWith('60') && d.length > 10) d = d.slice(2);
  if (!/^\d+$/.test(d)) return null;
  d = d.replace(/^0+/, '');
  const full = code + d;
  if (code === '+60' ? !/^\+60(1\d{8,9}|[3-9]\d{7,8})$/.test(full) : !/^\+[1-9]\d{7,14}$/.test(full)) return null;
  return full;
}
export const bookingSchema = z.object({
  idempotency_key: z.uuid(), variant_id: z.string().regex(/^[A-Za-z0-9-]{1,40}$/),
  addons: z.array(z.object({ variant_id: z.string().regex(/^[A-Za-z0-9-]{1,40}$/), qty: z.int().min(1).max(50) })).max(5),
  therapist_pref: z.enum(['any', 'male', 'female']), therapist_id: z.uuid().nullable(),
  date: z.iso.date(), time_min: z.int().min(0).max(1439),
  name: z.string().trim().min(2).max(100), phone: z.string().regex(/^\+[1-9]\d{7,14}$/), gender: z.enum(['male', 'female', 'undisclosed'] satisfies CustGender[]),
  note: z.string().max(500), consent: z.literal(true), lang: z.enum(['ms', 'en']), expected_total_sen: z.int().min(0),
});

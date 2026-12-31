import pg from 'pg';
import { randomUUID } from 'node:crypto';
// Hanya untuk pangkalan data setempat: ujian memadam tempahan.
export const url = process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error('Ujian DB hanya dibenarkan pada pangkalan data setempat');
pg.types.setTypeParser(20, Number);
export const pool = new pg.Pool({ connectionString: url, max: 8 });
export const A = '00000000-0000-4000-8000-000000000001', B = '00000000-0000-4000-8000-000000000002', C = '00000000-0000-4000-8000-000000000003';
export const U = { owner: '10000000-0000-4000-8000-000000000001', ops: '10000000-0000-4000-8000-000000000002', ther: '10000000-0000-4000-8000-000000000003', nobody: '10000000-0000-4000-8000-000000000004' };

type Who = keyof typeof U | 'anon' | 'service' | 'root';
export async function as<T = Record<string, unknown>>(who: Who, sql: string, params: unknown[] = [], hold?: () => Promise<void>): Promise<T[]> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    if (who !== 'root') {
      const role = who === 'anon' ? 'anon' : who === 'service' ? 'service_role' : 'authenticated';
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who in U ? { sub: U[who as keyof typeof U], role } : { role })]);
      await c.query(`set local role ${role}`);
    }
    const r = await c.query(sql, params);
    if (hold) await hold();
    await c.query('commit');
    return r.rows as T[];
  } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
}
export async function reset() {
  await as('root', `delete from public.bookings; delete from public.closed_dates; delete from public.time_off; delete from public.rooms; delete from public.rate_limits;
    update public.settings set schedule_enabled = true, buffer_min = 0, open_min = 540, close_min = 1320;
    update public.variants set price_sen = 15000, duration_min = 90 where id = 'B05-0';
    update public.shifts set start_min = 540, end_min = 1320; update public.therapists set active = true, user_id = null;`);
  // Buang akaun tinggalan ujian e2e supaya kiraan pemilik betul
  await as('root', `delete from auth.users where email like 'e2e-%@contoh.test'`);
  for (const [k, id] of Object.entries(U)) await as('root', `insert into auth.users(id, instance_id, aud, role, email) values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2) on conflict do nothing`, [id, `ujian-${k}@example.test`]);
  await as('root', `insert into public.profiles(user_id, full_name, role) values ($1,'Pemilik Ujian','owner'),($2,'Admin Ujian','ops'),($3,'Terapis Ujian','therapist') on conflict (user_id) do update set role = excluded.role, active = true`, [U.owner, U.ops, U.ther]);
  await as('root', `update public.therapists set user_id = $1 where id = $2`, [U.ther, A]);
}
export const day = (n: number) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
export const at = (d: string, min: number) => new Date(Date.parse(`${d}T00:00:00+08:00`) + min * 60e3).toISOString();
export const input = (o: Record<string, unknown> = {}) => ({ idempotency_key: randomUUID(), variant_id: 'B05-0', addons: [], therapist_pref: 'any', therapist_id: null, date: day(3), time_min: 600, name: 'Pelanggan Rekaan', phone: '+60100000000', gender: 'undisclosed', note: '', consent: true, lang: 'ms', ...o });
export const book = async (o: Record<string, unknown> = {}) => {
  const p = input(o);
  const [r] = await as<{ r: { ref: string; mode: string; total_sen: number } }>('service', 'select public.create_booking($1) r', [p]);
  const [b] = await as<{ id: string; version: number; status: string }>('root', 'select * from public.bookings where idempotency_key = $1', [p.idempotency_key]);
  return { ...r.r, id: b.id, version: b.version, p };
};
export const confirm = (who: Who, b: { id: string; version: number }, start: string, dur: number | null, th: string | null, agreed = false, room: string | null = null, hold?: () => Promise<void>) =>
  as(who, 'select public.confirm_booking($1,$2,$3,$4,$5,$6,$7)', [b.id, b.version, start, dur, th, room, agreed], hold);
export const get = async (id: string) => (await as<Record<string, any>>('root', 'select * from public.bookings where id = $1', [id]))[0];

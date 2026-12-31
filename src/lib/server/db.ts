import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createHmac } from 'node:crypto';
import type { Catalog } from '../types';
import * as seed from '../../data/seed';

const env = process.env;
export const configured = () => !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_SECRET_KEY && env.RATE_LIMIT_SALT);
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const anon = () => createClient(env.SUPABASE_URL!, env.SUPABASE_PUBLISHABLE_KEY!, opts);
/** Melangkaui RLS. Hanya untuk create_booking, had kadar dan pengurusan akaun selepas semakan pemilik. */
export const service = () => createClient(env.SUPABASE_URL!, env.SUPABASE_SECRET_KEY!, opts);
/** Klien atas nama pengguna yang log masuk. RLS berkuat kuasa. */
export async function userClient() {
  const jar = await cookies();
  return createServerClient(env.SUPABASE_URL!, env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: { name: 'rr-sesi' },
    cookies: { getAll: () => jar.getAll(), setAll: list => list.forEach(({ name, value, options }) => jar.set(name, value, { ...options, httpOnly: true, sameSite: 'lax', path: '/', secure: env.NODE_ENV === 'production' && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(env.SITE_URL ?? '') })) },
  });
}
export const seedCatalog = (): Catalog => ({ categories: seed.categories, services: seed.services, variants: seed.variants, addon_rules: [], achievements: seed.achievements, therapists: [], settings: seed.settings, closed_dates: [] });

export async function getCatalog(): Promise<Catalog> {
  if (!configured()) return seedCatalog();
  const c = anon(), q = await Promise.all([c.from('categories').select('*').order('sort'), c.from('services').select('*').order('sort'), c.from('variants').select('*').order('sort'), c.from('addon_rules').select('*'), c.from('achievements').select('*').order('sort'), c.from('public_therapists').select('*').order('display_name'), c.from('settings').select('*').single(), c.from('closed_dates').select('*').gte('date', new Date(Date.now() - 864e5).toISOString().slice(0, 10)).order('date')]);
  for (const r of q) if (r.error) throw new Error(`Katalog tidak dapat dimuatkan (${r.error.code})`);
  const [categories, services, variants, addon_rules, achievements, therapists, settings, closed_dates] = q.map(r => r.data) as never[];
  return { categories, services, variants, addon_rules, achievements, therapists, settings, closed_dates };
}

export const sameOrigin = (req: Request) => { const o = req.headers.get('origin'); try { return !!o && new URL(o).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host')); } catch { return false; } };
/** IP tidak disimpan; hanya cincangan berkunci dalam jadual had kadar yang dibersihkan selepas 2 hari. */
export async function allow(req: Request, bucket: string, limit: number, windowSec: number, extra?: string) {
  const id = extra ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'tiada';
  const key = `${bucket}:${createHmac('sha256', env.RATE_LIMIT_SALT!).update(id).digest('hex').slice(0, 32)}`;
  const { data, error } = await service().rpc('hit_rate_limit', { p_key: key, p_limit: limit, p_window_sec: windowSec });
  if (error) throw new Error('had kadar gagal');
  return data as boolean;
}
export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function readJson(req: Request, max = 20_000): Promise<unknown> { const s = await req.text(); if (s.length > max) return null; try { return JSON.parse(s); } catch { return null; } }

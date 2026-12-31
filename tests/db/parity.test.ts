// Demo dan SQL mesti memberi slot yang sama
import { afterAll, beforeAll, expect, it } from 'vitest';
import { A, B, as, at, book, confirm, day, pool, reset } from './helpers';
import { DemoEngine, freshConfig } from '../../src/demo/engine';
beforeAll(reset); afterAll(async () => { await reset(); await pool.end(); });
it('ketersediaan demo = SQL', async () => {
  const d = day(4), x = await book({ date: d }), y = await book({ date: d, time_min: 840 }); await confirm('ops', x, at(d, 600), 90, A); await confirm('ops', y, at(d, 840), 90, B, true);
  const cfg = freshConfig(); cfg.closed_dates = []; const e = new DemoEngine(cfg);
  for (const [t, th] of [[600, A], [840, B]] as const) { const r = e.create({ idempotency_key: crypto.randomUUID(), variant_id: 'B05-0', addons: [], therapist_pref: 'any', therapist_id: null, date: d, time_min: t, name: 'X Y', phone: '+60100000000', gender: 'undisclosed', note: '', consent: true, lang: 'ms', expected_total_sen: 15000 }); e.confirm(r.ok ? r.id! : '', 1, at(d, t), 90, th, null, true); }
  let n = 0;
  for (const dd of [day(0), d, day(5)]) for (const v of ['A01-0', 'B05-0', 'B06-0', 'B03-0', 'G01-0']) for (const p of ['any', 'male', 'female']) for (const th of [null, A, B]) { const [r] = await as<any>('anon', 'select public.get_availability($1,$2,$3,$4) r', [v, dd, p, th]); expect(e.availability(v, dd, p, th), [v, dd, p, th].join()).toEqual(r.r); n++; }
  expect(n).toBe(135);
});

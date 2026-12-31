import { writeFileSync } from 'node:fs';
import * as s from '../src/data/seed';
const q = (v: unknown): string => v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const ins = (t: string, rows: object[], key: string) => {
  const cols = Object.keys(rows[0]);
  return `insert into public.${t} (${cols.join(', ')}) values\n${rows.map(r => `  (${cols.map(c => q((r as Record<string, unknown>)[c])).join(', ')})`).join(',\n')}\non conflict (${key}) do nothing;\n`;
};
writeFileSync('supabase/migrations/20260101000400_seed_catalog.sql', `-- DIJANA oleh \`npm run seed:gen\` daripada src/data/seed.ts. Jangan sunting terus.
-- "on conflict do nothing": menjalankan semula tidak menimpa perubahan pemilik.
${ins('categories', s.categories, 'id')}
${ins('services', s.services, 'id')}
${ins('variants', s.variants, 'id')}
${ins('achievements', s.achievements, 'id')}
${ins('settings', [{ id: 1, ...s.settings }], 'id')}
${ins('wa_templates', s.waTemplates, 'key')}`);
console.log(`${s.categories.length} kategori, ${s.variants.length} pilihan harga, ${s.achievements.length} pencapaian`);

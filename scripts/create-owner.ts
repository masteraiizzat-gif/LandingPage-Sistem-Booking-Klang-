// Cipta pemilik pertama. Contoh: npm run owner:create -- --email=anda@contoh.my --nama="Nama Anda"
// Kata laluan ditaip secara tersembunyi, atau melalui OWNER_PASSWORD. Ia tidak dicetak atau disimpan.
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline';
import { existsSync } from 'node:fs';
import { Writable } from 'node:stream';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env, email = arg('email'), nama = arg('nama');
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !email || !nama) { console.error('Perlu SUPABASE_URL dan SUPABASE_SECRET_KEY dalam .env.local, serta --email dan --nama.'); process.exit(1); }
const ask = () => new Promise<string>(r => { process.stdout.write('Kata laluan (sekurang-kurangnya 10 aksara): '); const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, cb) => cb() }), terminal: true }); rl.question('', a => { rl.close(); console.log(); r(a); }); });
const password = process.env.OWNER_PASSWORD ?? await ask();
if (password.length < 10) { console.error('Kata laluan terlalu pendek.'); process.exit(1); }
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error || !data.user) { console.error('Gagal:', error?.message); process.exit(1); }
const r = await db.from('profiles').insert({ user_id: data.user.id, full_name: nama, email, role: 'owner' });
if (r.error) { await db.auth.admin.deleteUser(data.user.id); console.error('Gagal mencipta profil:', r.error.message, '- pastikan migrasi sudah dijalankan.'); process.exit(1); }
console.log('Pemilik dicipta. Log masuk di /admin.');

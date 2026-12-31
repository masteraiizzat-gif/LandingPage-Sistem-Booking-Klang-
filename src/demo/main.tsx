// Demo satu fail. Komponen sama seperti laman sebenar, data rekaan dalam memori sahaja, tiada pelayan.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminApp } from '../components/admin/AdminApp';
import { BookingPage } from '../components/Booking';
import { Home } from '../components/Home';
import { EnvCtx, saveDraft, type Env, type LinkProps, type Page } from '../components/nav';
import { PrivacyPage } from '../components/Privacy';
import type { Lang, Role } from '../lib/types';
import { demoAdminApi } from './adminApi';
import { DemoEngine, freshConfig, seedBookings } from './engine';
import hero from '../../public/brand/hero-terapis.webp';
import heroSm from '../../public/brand/hero-terapis-sm.webp';
import logo from '../../public/brand/logo-paksuden.webp';

// esbuild menukar gambar kepada data URI (teks); jenis Next.js pula ialah objek
const FILES = { '/brand/hero-terapis.webp': hero, '/brand/hero-terapis-sm.webp': heroSm, '/brand/logo-paksuden.webp': logo } as unknown as Record<string, string>;
const asset = (p: string) => FILES[p] ?? p;
type Route = { page: Page | 'admin'; lang: Lang; at?: string };
const NAMES: Record<Page, string> = { home: 'laman', book: 'tempah', privacy: 'privasi' };
const href: Env['href'] = (p, lang, h) => `#${h ?? NAMES[p]}${lang === 'en' ? '-en' : ''}`;
/** Hash yang tidak dikenali (contohnya pautan langkau) dibiarkan kepada pelayar. */
const parse = (hash: string): Route | null => {
  const m = hash.replace(/^#/, '').match(/^([a-z]+)(-en)?$/); if (!m) return hash ? null : { page: 'home', lang: 'ms' };
  const lang: Lang = m[2] ? 'en' : 'ms', page = (Object.keys(NAMES) as Page[]).find(k => NAMES[k] === m[1]);
  return m[1] === 'admin' ? { page: 'admin', lang: 'ms' } : page ? { page, lang } : ['servis', 'tentang', 'pencapaian', 'lokasi'].includes(m[1]) ? { page: 'home', lang, at: m[1] } : null;
};
const DLink = ({ href: h, onClick, ...p }: LinkProps) => <a {...p} href={h} onClick={e => { onClick?.(e); if (h === location.hash) dispatchEvent(new HashChangeEvent('hashchange')); }} />;
const make = (cb: () => void) => { const e = new DemoEngine(freshConfig(), cb); seedBookings(e); return e; };

function App() {
  const [r, setR] = useState<Route>(() => parse(location.hash) ?? { page: 'home', lang: 'ms' }), [role, setRole] = useState<Role>('owner'), [v, setV] = useState(0), [run, setRun] = useState(0);
  const pub = useRef('#laman'), bump = useRef(() => setV(x => x + 1)).current, engine = useMemo(() => make(bump), [run, bump]);
  useEffect(() => { const f = () => { const n = parse(location.hash); if (n) setR(n); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.lang = r.lang; if (r.page !== 'admin') pub.current = location.hash || '#laman'; if (r.at) document.getElementById(r.at)?.scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' }); }, [r]);
  const cat = useMemo(() => engine.catalog(), [engine, v]), admin = useMemo(() => demoAdminApi(engine, role, asset, bump), [engine, role, bump]);
  const env = useMemo<Env>(() => ({ Link: DLink, href, asset, demo: true, year: new Date().getFullYear(), api: {
    async availability(...a) { await new Promise(x => setTimeout(x, 150)); return engine.availability(...a); },
    async submit(i) { await new Promise(x => setTimeout(x, 400)); return engine.create(i); },
  } }), [engine]);
  const en = r.lang === 'en', inAdmin = r.page === 'admin', tab = (on: boolean) => `flex min-h-11 items-center rounded px-3 font-bold ${on ? 'bg-navy text-ivory' : 'underline underline-offset-4'}`;
  return <EnvCtx.Provider value={env}>
    <div id="demo" role="region" aria-label="Demo" className="sticky top-0 z-50 bg-gold text-navy"><div className="flex flex-wrap items-center gap-x-3 gap-y-0 px-4 py-1 text-[15px] leading-snug lg:px-6">
      <p className="mr-auto py-1"><b>DEMO</b>{en ? ': made-up data' : ': data rekaan'}<span className="max-sm:hidden">{en ? ', no booking is sent or saved' : ', tiada tempahan dihantar atau disimpan'}</span></p>
      <nav aria-label="Demo" className="flex"><a href={pub.current} className={tab(!inAdmin)} aria-current={!inAdmin ? 'page' : undefined}>{en ? 'Customer' : 'Pelanggan'}</a><a href="#admin" className={tab(inAdmin)} aria-current={inAdmin ? 'page' : undefined}>Admin</a></nav>
      {inAdmin && <div className="flex w-full items-center gap-3 pb-1 sm:w-auto sm:pb-0"><label className="flex items-center gap-2 font-bold">Peranan <select id="peranan" className="min-h-11 rounded border border-navy bg-ivory px-2 text-[16px]" value={role} onChange={e => setRole(e.target.value as Role)}><option value="owner">Pemilik</option><option value="ops">Admin</option><option value="therapist">Terapis</option></select></label><button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={() => { saveDraft(null); setRun(x => x + 1); }}>Set semula demo</button></div>}
    </div></div>
    {r.page === 'home' && <Home lang={r.lang} cat={cat} />}{r.page === 'book' && <BookingPage key={run} lang={r.lang} cat={cat} />}{r.page === 'privacy' && <PrivacyPage lang={r.lang} />}{inAdmin && <AdminApp key={`${role}-${run}`} api={admin} />}
  </EnvCtx.Provider>;
}
createRoot(document.getElementById('app')!).render(<App />);

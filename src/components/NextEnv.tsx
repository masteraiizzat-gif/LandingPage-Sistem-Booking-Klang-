'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Availability, SubmitResult } from '../lib/types';
import { EnvCtx, type Env, type LinkProps } from './nav';
const paths = { home: '', book: '/tempah', privacy: '/privasi' };
const NLink = (p: LinkProps) => <Link {...p} />;
const env: Omit<Env, 'year'> = {
  Link: NLink, demo: false, asset: p => p, href: (p, lang, hash) => ((lang === 'en' ? '/en' : '') + paths[p] || '/') + (hash ? `#${hash}` : ''),
  api: {
    async availability(variant, date, pref, therapist) { const r = await fetch(`/api/availability?${new URLSearchParams({ variant, date, pref, ...(therapist ? { therapist } : {}) })}`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(); return await r.json() as Availability; },
    async submit(input) { const r = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(20000) }); return await r.json() as SubmitResult; },
  },
};
export const NextEnv = ({ year, children }: { year: number; children: ReactNode }) => <EnvCtx.Provider value={{ ...env, year }}>{children}</EnvCtx.Provider>;

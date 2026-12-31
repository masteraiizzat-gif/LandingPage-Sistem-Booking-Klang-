'use client';
import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import type { Availability, BookingInput, Lang, SubmitResult } from '../lib/types';
export type Page = 'home' | 'book' | 'privacy';
export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string; children?: ReactNode };
export interface PublicApi { availability(variant: string, date: string, pref: string, therapist: string | null): Promise<Availability>; submit(input: BookingInput): Promise<SubmitResult> }
/** Memisahkan paparan daripada penghala: Next.js dalam produksi, hash dalam demo. */
export interface Env { Link: ComponentType<LinkProps>; href(p: Page, lang: Lang, hash?: string): string; asset(path: string): string; api: PublicApi; demo: boolean; year: number }
export const EnvCtx = createContext<Env>(null as unknown as Env);
export const useEnv = () => useContext(EnvCtx);

const KEY = 'rr-klang-draf';
export interface Draft { step: number; variant: string | null; cups: Record<string, number>; pref: 'any' | 'male' | 'female'; therapist: string | null; date: string | null; time: number | null; name: string; code: string; phone: string; gender: 'male' | 'female' | 'undisclosed' | null; note: string; consent: boolean; key: string | null; keyFor: string | null }
export const emptyDraft: Draft = { step: 0, variant: null, cups: {}, pref: 'any', therapist: null, date: null, time: null, name: '', code: '+60', phone: '', gender: null, note: '', consent: false, key: null, keyFor: null };
let mem: Draft | null = null; // sandaran jika pelayar menyekat storan
export const loadDraft = (): Draft => { try { return { ...emptyDraft, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }; } catch { return mem ?? emptyDraft; } };
// Draf disimpan dalam tab ini sahaja supaya pilihan kekal apabila bahasa atau halaman bertukar. Dipadam selepas berjaya.
export const saveDraft = (d: Draft | null) => { mem = d; try { if (d) sessionStorage.setItem(KEY, JSON.stringify(d)); else sessionStorage.removeItem(KEY); } catch { /* storan disekat */ } };
export const chooseService = (variant: string) => { const d = loadDraft(); saveDraft({ ...d, variant, cups: d.variant === variant ? d.cups : {}, time: d.variant === variant ? d.time : null, step: 0 }); };

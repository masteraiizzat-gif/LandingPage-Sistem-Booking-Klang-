import type { Lang } from './types';
// Malaysia sentiasa UTC+8 tanpa waktu musim panas.
const KL = 8 * 3600e3;
export const klDate = (iso: string | number = Date.now()) => new Date(new Date(iso).getTime() + KL).toISOString().slice(0, 10);
export const klMin = (iso: string | number) => { const d = new Date(new Date(iso).getTime() + KL); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const toIso = (date: string, min: number) => new Date(Date.parse(`${date}T00:00:00Z`) - KL + min * 60e3).toISOString();
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const DAYS = { ms: ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const MONTHS = { ms: ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
export const fmtDate = (date: string, lang: Lang, short = false) => {
  const [y, m, d] = date.split('-').map(Number); const w = DAYS[lang][weekday(date)], mo = MONTHS[lang][m - 1];
  return short ? `${w.slice(0, 3)}, ${d} ${mo.slice(0, 3)}` : `${w}, ${d} ${mo} ${y}`;
};
export const fmtTime = (min: number, lang: Lang) => {
  const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, '0'), h12 = h % 12 || 12;
  const part = lang === 'en' ? (h < 12 ? 'am' : 'pm') : h < 12 ? 'pagi' : h < 13 ? 'tengah hari' : h < 19 ? 'petang' : 'malam';
  return `${h12}.${mm} ${part}`;
};
export const fmtDur = (min: number | null, lang: Lang) => min === null ? (lang === 'ms' ? 'Tempoh akan disahkan oleh admin' : 'Duration to be confirmed by our admin') : `${min} ${lang === 'ms' ? 'minit' : 'minutes'}`;
export const rm = (sen: number) => { const neg = sen < 0 ? '-' : '', a = Math.abs(sen); return `${neg}RM${Math.floor(a / 100).toLocaleString('en-US')}${a % 100 ? '.' + String(a % 100).padStart(2, '0') : ''}`; };
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const fromHhmm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

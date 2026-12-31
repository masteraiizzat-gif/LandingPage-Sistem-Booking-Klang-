import type { Booking, Lang, WaTemplate } from './types';
import { fmtDate, fmtTime, klDate, klMin, rm } from './format';
import { SITE } from './site';
export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
/** Mesej pelanggan. Sengaja tanpa jenis rawatan, nota atau telefon. */
export const customerMsg = (ref: string, lang: Lang) => lang === 'ms'
  ? `Salam Admin Klang, saya ingin menyemak tempahan ${ref} di Rest & Relax Reflexsologi PSD. Terima kasih.`
  : `Hello Klang Admin, I would like to check booking ${ref} at Rest & Relax Reflexsologi PSD. Thank you.`;
export const generalMsg = (lang: Lang) => lang === 'ms' ? 'Salam Admin Klang, saya ingin bertanya tentang perkhidmatan di Rest & Relax Reflexsologi PSD. Terima kasih.' : 'Hello Klang Admin, I would like to ask about your services at Rest & Relax Reflexsologi PSD. Thank you.';
export const ALLOWED_TOKENS = ['rujukan', 'nama', 'tarikh', 'masa'] as const;
export const badTokens = (body: string) => [...body.matchAll(/\[([^\]]*)\]?/g)].map(m => m[1]).filter(k => !(ALLOWED_TOKENS as readonly string[]).includes(k));
export function renderTemplate(t: WaTemplate, b: Booking, lang: Lang = b.lang) {
  const when = t.key === 'alt_proposed' && b.alt_start ? b.alt_start : b.start_at ?? b.requested_start;
  const v: Record<string, string> = { rujukan: b.ref, nama: b.customer_name.split(' ')[0], tarikh: fmtDate(klDate(when), lang), masa: fmtTime(klMin(when), lang) };
  return (lang === 'ms' ? t.body_ms : t.body_en).replace(/\[(rujukan|nama|tarikh|masa)\]/g, (_, k: string) => v[k]);
}
export const GENDER = { male: 'Lelaki', female: 'Wanita', undisclosed: 'Tidak dinyatakan', any: 'Tiada keutamaan' } as const;
export const STATUS_MS = { pending: 'Menunggu pengesahan', alt_proposed: 'Masa lain dicadangkan', confirmed: 'Disahkan', completed: 'Selesai', no_show: 'Tidak hadir', cancelled: 'Dibatalkan' } as const;
export const itemsText = (b: Booking) => b.items.map(i => i.name_ms + (i.variant_ms ? ` (${i.variant_ms})` : '') + (i.qty > 1 ? ` ×${i.qty}` : '') + (i.needs_check ? ' [semak kesesuaian]' : '')).join(' + ');
/** Kad dalaman untuk panel sahaja. Mengandungi data peribadi, jangan masukkan ke dalam URL. */
export function internalCard(b: Booking, therapistName: (id: string) => string) {
  const at = b.start_at ?? b.requested_start, th = b.therapist_id ?? b.requested_therapist_id;
  return [`TEMPAHAN BAHARU — ${SITE.name}`, `Rujukan ${b.ref} • Cawangan Klang`, `Nama ${b.customer_name}${b.is_guardian ? ' (penjaga)' : ''} | Telefon ${b.phone} | Jantina ${GENDER[b.gender]}`, `Rawatan ${itemsText(b)}`,
    `Terapis ${th ? therapistName(th) : GENDER[b.therapist_pref]}`, `Tarikh ${fmtDate(klDate(at), 'ms')} | Masa ${fmtTime(klMin(at), 'ms')} | Tempoh ${b.duration_min ? `${b.duration_min} minit` : 'belum ditetapkan'}`,
    `Jumlah bayaran ${rm(b.total_sen)} | Nota ${b.note || 'Tiada'}`, `Status ${STATUS_MS[b.status].toUpperCase()}`, ...(b.status === 'pending' ? ['Sila semak jadual dan sahkan tempahan ini.'] : [])].join('\n');
}

'use client';
import type { Lang } from '../lib/types';
import { T } from '../lib/i18n';
import { SITE } from '../lib/site';
import { Footer, Header } from './Chrome';
const P: [string, string, string, string][] = [
  ['Maklumat yang kami kumpul', 'Information we collect', 'Nama, nombor WhatsApp, jantina jika anda mahu menyatakannya, nota pilihan serta butiran tempahan. Kami tidak meminta nombor kad pengenalan, diagnosis atau gambar perubatan.', 'Your name, WhatsApp number, gender if you choose to state it, an optional note and booking details. We do not ask for identity card numbers, diagnoses or medical images.'],
  ['Tujuan', 'Purpose', 'Untuk menyemak, mengesahkan dan mengurus tempahan anda di cawangan Klang. Kami tidak menggunakan maklumat ini untuk pemasaran tanpa persetujuan berasingan.', 'To check, confirm and manage your booking at our Klang branch. We do not use this information for marketing without separate consent.'],
  ['Siapa yang boleh melihatnya', 'Who can see it', 'Pemilik dan admin operasi. Terapis hanya melihat jadual tugasan sendiri: nama pertama, servis dan masa. Maklumat disimpan pada pelayan penyedia pangkalan data kami.', 'The owner and operations admin. Therapists only see their own schedule: first name, service and time. Information is stored on our database provider’s servers.'],
  ['WhatsApp', 'WhatsApp', 'Pautan WhatsApp hanya mengandungi kod rujukan. Jenis rawatan, nota dan nombor telefon anda tidak dimasukkan ke dalam mesej siap ditulis. Penggunaan WhatsApp tertakluk kepada dasar WhatsApp.', 'WhatsApp links only contain your reference code. Your treatment, note and phone number are not included in the ready-written message. Use of WhatsApp is subject to its own policies.'],
  ['Tempoh simpanan', 'How long we keep it', 'Selepas tempoh simpanan yang ditetapkan pemilik, nama, telefon dan nota boleh dipadam daripada rekod. Nilai dan jenis servis dikekalkan tanpa identiti untuk rekod perniagaan.', 'After the retention period set by the owner, your name, phone and note can be erased from our records. The value and type of service are kept without identity for business records.'],
  ['Hak anda', 'Your rights', 'Anda boleh meminta salinan, pembetulan atau pemadaman maklumat anda, atau menarik balik persetujuan, dengan menghubungi Admin Klang.', 'You may ask for a copy, correction or deletion of your information, or withdraw consent, by contacting our Klang Admin.'],
];
export function PrivacyPage({ lang }: { lang: Lang }) {
  const t = T(lang), i = lang === 'ms' ? 0 : 1;
  return <><Header lang={lang} page="privacy" /><main id="kandungan" className="wrap band"><h1 className="text-[clamp(40px,6vw,68px)]">{t('privacy')}</h1><div className="mt-10 max-w-[70ch] space-y-8 text-[17px]">{P.map(p => <section key={p[1]}><h2 className="!text-[30px]">{p[i]}</h2><p className="mt-2">{p[2 + i]}</p></section>)}<p className="font-bold">{t('admin_klang')}: {SITE.adminPhone}</p></div></main><Footer lang={lang} /></>;
}

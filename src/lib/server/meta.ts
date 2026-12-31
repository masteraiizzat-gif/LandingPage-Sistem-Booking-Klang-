import type { Metadata } from 'next';
import type { Catalog, Lang } from '../types';
import { SITE } from '../site';
import { hhmm } from '../format';
export const base = () => (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const M = {
  home: { p: '', ms: ['Refleksologi & Urutan Tradisional di Klang | Rest & Relax by Pak Su Den', 'Refleksologi, urutan tradisional Melayu dan Jawa, bekam serta penjagaan diri di Taman Intan, Klang. Lihat harga penuh dan tempah slot. Mudah dari Shah Alam dan Setia Alam.'], en: ['Reflexology & Traditional Massage in Klang | Rest & Relax by Pak Su Den', 'Reflexology, traditional Malay and Javanese massage, cupping and self-care in Taman Intan, Klang. See full prices and book a slot. Easy to reach from Shah Alam and Setia Alam.'] },
  book: { p: '/tempah', ms: ['Tempah Slot | Rest & Relax Reflexsologi PSD, Klang', 'Pilih servis, terapis dan masa, kemudian hantar permintaan tempahan ke cawangan Klang. Tiada deposit.'], en: ['Book a Slot | Rest & Relax Reflexsologi PSD, Klang', 'Choose a service, therapist and time, then send your booking request to our Klang branch. No deposit.'] },
  privacy: { p: '/privasi', ms: ['Notis Privasi | Rest & Relax Reflexsologi PSD, Klang', 'Cara maklumat tempahan anda dikumpul, digunakan dan dipadam.'], en: ['Privacy Notice | Rest & Relax Reflexsologi PSD, Klang', 'How your booking information is collected, used and erased.'] },
};
export function meta(page: keyof typeof M, lang: Lang): Metadata {
  const m = M[page], [title, description] = m[lang], url = (l: Lang) => `${base()}${l === 'en' ? '/en' : ''}${m.p}` || '/';
  return { title, description, metadataBase: new URL(base()), alternates: { canonical: url(lang), languages: { 'ms-MY': url('ms'), en: url('en'), 'x-default': url('ms') } }, icons: { icon: '/brand/ikon.png', apple: '/brand/ikon.png' }, openGraph: { title, description, url: url(lang), siteName: 'Rest & Relax Reflexsologi PSD', locale: lang === 'ms' ? 'ms_MY' : 'en_US', type: 'website', images: [{ url: '/brand/kongsi.jpg', width: 1200, height: 630, alt: 'Rest & Relax Reflexsologi PSD by Pak Su Den, Klang' }] }, twitter: { card: 'summary_large_image' } };
}
export const localBusiness = (c: Catalog, lang: Lang) => JSON.stringify({
  '@context': 'https://schema.org', '@type': 'HealthAndBeautyBusiness', '@id': `${base()}/#perniagaan`, name: 'Rest & Relax Reflexsologi PSD', url: base() + (lang === 'en' ? '/en' : ''), telephone: '+601154460013', image: `${base()}/brand/kongsi.jpg`, logo: `${base()}/brand/ikon.png`, priceRange: 'RM10–RM500', currenciesAccepted: 'MYR',
  address: { '@type': 'PostalAddress', streetAddress: SITE.street, addressLocality: 'Klang', addressRegion: 'Selangor', postalCode: '41300', addressCountry: 'MY' }, geo: { '@type': 'GeoCoordinates', latitude: SITE.lat, longitude: SITE.lng }, hasMap: SITE.maps, areaServed: ['Klang', 'Taman Intan', 'Shah Alam', 'Setia Alam'], sameAs: [SITE.facebook, SITE.brand],
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: hhmm(c.settings.open_min), closes: hhmm(c.settings.close_min) }, ...c.closed_dates.map(d => ({ '@type': 'OpeningHoursSpecification', validFrom: d.date, validThrough: d.date, opens: '00:00', closes: '00:00' }))],
}).replace(/</g, '\\u003c');

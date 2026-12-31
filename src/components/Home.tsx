'use client';
import { useMemo, useState } from 'react';
import type { Catalog, Lang, Service, Variant } from '../lib/types';
import { T, t as tr } from '../lib/i18n';
import { fmtDur, rm } from '../lib/format';
import { SITE } from '../lib/site';
import { generalMsg, waLink } from '../lib/wa';
import { chooseService, useEnv } from './nav';
import { Footer, Header, StickyBar } from './Chrome';

export const L = <K extends string>(o: { [P in `${K}_ms` | `${K}_en`]: string }, k: K, lang: Lang) => o[`${k}_${lang}` as `${K}_ms`];
function BookLink({ v, lang, className, children, label }: { v: Variant; lang: Lang; className: string; children: React.ReactNode; label?: string }) {
  const { Link, href } = useEnv(); const h = href('book', lang);
  return <Link href={h.startsWith('#') ? h : `${h}?servis=${v.id}`} onClick={() => chooseService(v.id)} aria-label={label} className={className}>{children}</Link>;
}

export function Home({ lang, cat }: { lang: Lang; cat: Catalog }) {
  const t = T(lang), { Link, href, asset } = useEnv(), hero = cat.settings.hero_image, name = (s: Service) => L(s, 'name', lang);
  const featured = cat.services.filter(s => s.featured && s.kind === 'service').slice(0, 3);
  const vOf = (id: string) => cat.variants.filter(v => v.service_id === id).sort((a, b) => a.sort - b.sort);
  return <><Header lang={lang} page="home" /><main id="kandungan">
    <section className="hero dark-zone"><div className="wrap hero-grid">
      <div className="hero-pic"><div className="hero-arch"><i className="tabur" /></div><img src={hero ?? asset('/brand/hero-terapis.webp')} srcSet={hero ? undefined : `${asset('/brand/hero-terapis-sm.webp')} 543w, ${asset('/brand/hero-terapis.webp')} 905w`} sizes="(min-width:900px) 620px, 330px" width={905} height={900} className={hero ? 'cover' : ''} alt={hero ? '' : t('hero_alt')} fetchPriority="high" /></div>
      <div className="relative pb-12 pt-6 lg:py-16"><p className="text-[14px] font-bold text-gold">{t('place')}</p><h1 className="mt-3 max-w-[14ch]">{t('h1')}</h1><p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-ivory/90">{t('lead')}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href={href('book', lang)} className="btn btn-gold">{t('book')}</Link><Link href={href('home', lang, 'servis')} className="link inline-flex min-h-11 items-center">{t('see_prices')}</Link></div></div>
    </div>
      <div className="relative border-t border-gold/40"><ul className="wrap flex flex-col gap-x-10 gap-y-1 py-5 font-semibold sm:flex-row sm:flex-wrap sm:justify-between">{(['fact1', 'fact2', 'fact3'] as const).map(k => <li key={k}>{t(k)}</li>)}</ul></div><div className="pucuk" aria-hidden />
    </section>

    {featured.length > 0 && <section className="wrap band"><h2>{t('feat_title')}</h2><div className="mt-10 grid border-t-2 border-navy md:grid-cols-3">
      {featured.map((s, i) => { const v = vOf(s.id)[0]; return v && <article key={s.id} className={`flex flex-col border-b border-line py-8 md:border-b-0 md:pb-0 ${i ? 'md:border-l md:pl-8' : ''} ${i < 2 ? 'md:pr-8' : ''}`}>
        {s.image_url && <img src={s.image_url} alt="" loading="lazy" className="mb-5 aspect-[4/3] w-full rounded object-cover" />}<h3 className="md:min-h-[2.1em]">{name(s)}</h3><p className="mt-3 max-w-[40ch] text-mute">{L(s, 'desc', lang)}</p>
        <p className="mt-6 flex items-baseline gap-3 md:mt-auto md:pt-6"><span className="big">{rm(v.price_sen)}</span><span className="font-semibold text-mute">{fmtDur(v.duration_min, lang)}</span></p>
        <BookLink v={v} lang={lang} className="btn btn-navy mt-6 self-start" label={`${t('choose_this')}: ${name(s)}`}>{t('choose_this')}</BookLink></article>; })}</div></section>}

    <CatalogSection lang={lang} cat={cat} />

    <section className="wrap band"><h2 className="max-w-[16ch]">{t('exp_title')}</h2><div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-12">{([1, 2, 3] as const).map(n => <div key={n} className="border-t-2 border-gold pt-5"><h3>{t(`exp${n}_h`)}</h3><p className="mt-3 max-w-[44ch]">{t(`exp${n}`)}</p></div>)}</div></section>

    <section id="tentang" className="bg-[#EFE7D6]"><div className="wrap band grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
      <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-t-full bg-navy text-ivory">
        {cat.settings.about_image ? <img src={cat.settings.about_image} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" /> : <div className="flex aspect-[4/5] flex-col items-center justify-end"><i className="tabur absolute inset-0 opacity-20" aria-hidden /><img src={asset('/brand/logo-paksuden.webp')} width={492} height={358} alt="Pak Su Den" loading="lazy" className="relative w-[62%]" /><p className="relative mb-9 mt-9 flex items-end gap-4"><span className="font-serif text-[128px] font-bold leading-[.72] text-gold lining-nums">23</span><span className="max-w-[9ch] font-bold leading-tight">{t('years')}</span></p><div className="pucuk relative w-full" aria-hidden /></div>}</div>
      <div className="pt-6 md:pt-0"><h2>{t('about_title')}</h2><div className="mt-6 max-w-[60ch] space-y-4 text-[17px]"><p>{t('about1')}</p><p>{t('about2')}</p><p>{t('about3')}</p></div><a className="link mt-6 inline-flex min-h-11 items-center" href={SITE.brand} target="_blank" rel="noopener noreferrer">{t('brand_site')}</a></div></div></section>

    <Awards lang={lang} cat={cat} />

    <section className="wrap band grid gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"><h2>{t('faq_title')}</h2><div className="border-t-2 border-navy">{([1, 2, 3, 4, 5] as const).map(n => <details key={n} className="group border-b border-line" open={n === 1}><summary className="flex min-h-[64px] items-center justify-between gap-4 py-4 text-[18px] font-bold">{t(`q${n}`)}<svg className="shrink-0 transition-transform group-open:rotate-45" width="20" height="20" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M10 2v16M2 10h16" /></svg></summary><p className="max-w-[66ch] pb-6">{t(`a${n}`)}</p></details>)}</div></section>

    <section id="lokasi" className="border-t border-line"><div className="wrap band grid gap-10 md:grid-cols-2 md:gap-16"><div><h2>{t('loc_title')}</h2><p className="mt-5 max-w-[44ch] text-[17px]">{t('loc_near')}</p><div className="mt-7 flex flex-wrap gap-3"><a className="btn btn-navy" href={SITE.maps} target="_blank" rel="noopener noreferrer">{t('directions')}</a><a className="btn btn-line" href={waLink(SITE.adminWa, generalMsg(lang))} target="_blank" rel="noopener noreferrer">{t('wa_admin')}</a></div></div>
      <dl className="grid content-start gap-6 border-t-2 border-navy pt-6 text-[17px] [&_dt]:font-bold">{[[t('address'), <>{lang === 'ms' ? SITE.street : SITE.street_en}, {SITE.postcode} {SITE.city}, {SITE.state}.</>], [t('hours'), t('hours_v')], [t('admin_klang'), SITE.adminPhone], ['Pak Su Den', SITE.founderPhone]].map(([a, b], i) => <div key={i}><dt>{a}</dt><dd className="mt-1">{b}</dd></div>)}</dl></div></section>
  </main><Footer lang={lang} /><StickyBar lang={lang} /></>;
}

function CatalogSection({ lang, cat }: { lang: Lang; cat: Catalog }) {
  const t = T(lang), [q, setQ] = useState(''), [c, setC] = useState('');
  const norm = (s: string) => s.toLowerCase().normalize('NFKD');
  const shown = useMemo(() => cat.categories.filter(x => !c || x.id === c).map(x => ({ x, list: cat.services.filter(s => s.category_id === x.id && norm([s.name_ms, s.name_en, s.desc_ms, s.desc_en, x.name_ms, x.name_en].join(' ')).includes(norm(q.trim()))) })).filter(g => g.list.length), [q, c, cat]);
  const n = shown.reduce((k, g) => k + cat.variants.filter(v => g.list.some(s => s.id === v.service_id)).length, 0);
  return <section id="servis" className="bg-white"><div className="wrap band"><div className="grid gap-6 md:grid-cols-2 md:items-end"><div><h2>{t('cat_title')}</h2><p className="mt-4 max-w-[52ch] text-[17px]">{t('cat_lead')}</p></div>
    <div><label className="lab" htmlFor="cari">{t('search')}</label><input id="cari" type="search" className="field" value={q} onChange={e => setQ(e.target.value)} placeholder={t('search_ph')} autoComplete="off" /></div></div>
    <div className="mt-8 grid gap-x-14 lg:grid-cols-[250px_minmax(0,1fr)]">
      <div role="group" aria-label={t('nav_services')} className="scroll-x -mx-5 flex gap-2 px-5 pb-3 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:px-0">{[{ id: '', name_ms: tr('ms', 'all'), name_en: tr('en', 'all') }, ...cat.categories].map(x => <button key={x.id} type="button" aria-pressed={c === x.id} onClick={() => setC(x.id)} className="chip shrink-0 lg:whitespace-normal lg:text-left">{L(x, 'name', lang)}</button>)}</div>
      <div><p className="text-[15px] font-semibold text-mute" aria-live="polite">{n} {t('options_n')}</p>
        {!n && <div className="py-10"><p>{t('no_result')}</p><button type="button" className="btn btn-line mt-4" onClick={() => { setQ(''); setC(''); }}>{t('clear')}</button></div>}
        {shown.map(({ x, list }) => <section key={x.id} className="pt-9 first-of-type:pt-3" aria-labelledby={`k-${x.id}`}><h3 id={`k-${x.id}`} className="border-b-2 border-navy pb-3 text-[32px]">{L(x, 'name', lang)}</h3>
          {(L(x, 'note', lang) || x.sensitive) && <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-4"><p className="max-w-[60ch] text-mute">{L(x, 'note', lang)}</p>{x.sensitive && <a className="link inline-flex min-h-11 items-center" href={waLink(SITE.adminWa, generalMsg(lang))} target="_blank" rel="noopener noreferrer">{t('ask_private')}</a>}</div>}
          <Matrix lang={lang} cat={cat} list={list.filter(s => cat.variants.filter(v => v.service_id === s.id).length > 1)} />
          {list.map(s => { const vs = cat.variants.filter(v => v.service_id === s.id); if (vs.length !== 1) return null; const v = vs[0], nm = L(s, 'name', lang), d = L(s, 'desc', lang);
            return <div key={s.id} className="row"><div className="row-span-2 md:row-span-1"><p className="text-[17px] font-bold">{nm}</p>{d && <p className="mt-0.5 text-[15px] text-mute">{d}</p>}{s.kind === 'service' && v.duration_min && <p className="mt-0.5 text-[15px] font-semibold text-mute">{fmtDur(v.duration_min, lang)}</p>}</div>
              <p className="price self-end justify-self-end md:self-center">{rm(v.price_sen)}</p>{s.kind === 'addon' ? <span className="self-start text-[15px] font-semibold text-mute md:w-[84px] md:self-center md:text-center">{t('addon_label')}</span> : <BookLink v={v} lang={lang} label={`${t('choose')} ${nm}, ${rm(v.price_sen)}`} className="btn btn-line btn-sm w-[84px] self-start">{t('choose')}</BookLink>}</div>; })}
        </section>)}</div></div></div></section>;
}

/** Jadual pada desktop, pemilih jenis dan kemasan pada telefon. */
function Matrix({ lang, cat, list }: { lang: Lang; cat: Catalog; list: Service[] }) {
  const t = T(lang), [si, setS] = useState(''), [vi, setV] = useState(0); if (!list.length) return null;
  const vs = (id: string) => cat.variants.filter(v => v.service_id === id).sort((a, b) => a.sort - b.sort), s = list.find(x => x.id === si) ?? list[0], row = vs(s.id), v = row[vi] ?? row[0], heads = vs(list[0].id);
  return <><table className="mt-3 hidden w-full border-collapse md:table"><thead><tr><th scope="col" className="py-3 text-left font-bold">{t('nail_type')}</th>{heads.map(h => <th key={h.id} scope="col" className="w-[15%] py-3 text-center font-bold">{L(h, 'name', lang)}</th>)}</tr></thead>
    <tbody>{list.map(x => <tr key={x.id} className="border-t border-line"><th scope="row" className="py-4 pr-3 text-left"><span className="block text-[17px] font-bold">{L(x, 'name', lang)}</span><span className="text-[15px] font-normal text-mute">{L(x, 'desc', lang)}</span></th>{vs(x.id).map(y => <td key={y.id} className="px-1 py-3 text-center"><BookLink v={y} lang={lang} label={`${t('choose')} ${L(x, 'name', lang)} ${L(y, 'name', lang)}, ${rm(y.price_sen)}`} className="btn btn-line btn-sm w-full !px-1 tabular-nums">{rm(y.price_sen)}</BookLink></td>)}</tr>)}</tbody></table>
    <div className="pt-5 md:hidden"><fieldset><legend className="lab">{t('nail_type')}</legend><div className="grid grid-cols-2 gap-2">{list.map(x => <label key={x.id} className="chip justify-center whitespace-normal text-center"><input type="radio" name="jenis" className="sr" checked={x.id === s.id} onChange={() => setS(x.id)} />{L(x, 'name', lang)}</label>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="lab">{t('nail_finish')}</legend><div className="grid grid-cols-4 gap-2">{row.map((y, i) => <label key={y.id} className="chip justify-center !px-1"><input type="radio" name="kemasan" className="sr" checked={y.id === v.id} onChange={() => setV(i)} />{L(y, 'name', lang)}</label>)}</div></fieldset>
      <div className="mt-5 flex items-center justify-between gap-4 border-b border-line pb-5"><p aria-live="polite"><span className="big block">{rm(v.price_sen)}</span><span className="text-[15px] text-mute">{L(s, 'desc', lang)}</span></p><BookLink v={v} lang={lang} className="btn btn-navy">{t('choose')}</BookLink></div></div></>;
}

function Awards({ lang, cat }: { lang: Lang; cat: Catalog }) {
  const t = T(lang), [all, setAll] = useState(false), a = [...cat.achievements].sort((x, y) => x.sort - y.sort), main = a.find(x => x.highlight === 'main'), pod = a.filter(x => x.highlight === 'podium'), years = [...new Set(a.map(x => x.year))].sort((x, y) => y - x);
  return <section id="pencapaian" className="dark-zone relative overflow-hidden bg-navy text-ivory"><div className="pucuk pucuk-flip" aria-hidden /><div className="wrap band">
    <div className="grid gap-5 md:grid-cols-2 md:items-end"><h2>{t('aw_title')}</h2><p className="max-w-[46ch] text-[17px] md:justify-self-end">{t('aw_lead')}</p></div>
    <div className="mt-12 grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-0">
      {main && <article className="relative bg-gold p-7 text-navy sm:p-10"><p className="font-bold">{main.year}{main.place && `, ${main.place}`}</p><p className="mt-4 font-serif text-[clamp(48px,7.4vw,96px)] font-bold leading-[.9]">{main.award}</p><p className="mt-6 text-lg font-bold">{main.event}</p></article>}
      <div className="grid md:pl-12">{pod.map((p, i) => <article key={p.id} className={`flex flex-col justify-center py-6 ${i ? 'border-t border-gold/50' : 'md:pt-0'}`}><p className="font-bold text-gold">{p.year}{p.place && `, ${p.place}`}</p><p className="mt-2 font-serif text-[34px] font-bold leading-none lining-nums">{p.award}</p><p className="mt-2">{p.event}</p></article>)}</div></div>
    <button type="button" aria-expanded={all} aria-controls="semua" onClick={() => setAll(!all)} className="btn btn-line mt-10">{all ? t('aw_hide') : t('aw_all')} ({a.length})</button>
    <div id="semua" hidden={!all} className="mt-12">{years.map(y => <div key={y} className="grid gap-4 border-t border-gold/50 py-8 md:grid-cols-[180px_minmax(0,1fr)]"><h3 className="text-[52px] leading-none text-gold">{y}</h3><ol className="grid gap-x-12 md:grid-cols-2">{a.filter(x => x.year === y).map(x => <li key={x.id} className="border-b border-white/15 py-3.5"><p className="font-bold">{x.award}</p>{(x.event || x.place) && <p className="text-[15px] text-ivory/80">{[x.event, x.place].filter(Boolean).join(', ')}</p>}</li>)}</ol></div>)}</div>
  </div></section>;
}

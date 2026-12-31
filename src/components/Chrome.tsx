'use client';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../lib/types';
import { T } from '../lib/i18n';
import { SITE } from '../lib/site';
import { generalMsg, waLink } from '../lib/wa';
import { useEnv, type Page } from './nav';

export function Brand({ small }: { small?: boolean }) {
  const { asset } = useEnv();
  return <span className="flex items-center gap-3">
    <img src={asset('/brand/logo-paksuden.webp')} width={492} height={358} alt="" className={small ? 'h-10 w-auto' : 'h-11 w-auto lg:h-12'} />
    <span className="leading-tight"><span className="block text-[12px] font-extrabold min-[380px]:text-[14px] lg:text-[15px]">{SITE.name}</span><span className="block text-[12px] font-semibold text-gold min-[380px]:text-[13px]">{SITE.by}</span></span>
  </span>;
}
export function Header({ lang, page }: { lang: Lang; page: Page }) {
  const t = T(lang), { Link, href } = useEnv(), [open, setOpen] = useState(false), btn = useRef<HTMLButtonElement>(null), other: Lang = lang === 'ms' ? 'en' : 'ms';
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  const items = ([['nav_services', 'servis'], ['nav_about', 'tentang'], ['nav_awards', 'pencapaian'], ['nav_location', 'lokasi']] as const).map(([k, h]) => <Link key={h} href={href('home', lang, h)} onClick={() => setOpen(false)} className="flex min-h-11 items-center py-2 font-semibold hover:text-gold">{t(k)}</Link>);
  const sw = <Link href={href(page, other)} className="relative flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-bold"><span className="sr">{t('switch_lang')}: </span><span className={lang === 'ms' ? 'text-gold' : 'opacity-75'}>BM</span><span aria-hidden className="opacity-50">/</span><span className={lang === 'en' ? 'text-gold' : 'opacity-75'}>EN</span></Link>;
  return <header className="dark-zone sticky top-0 z-40 bg-navy text-ivory">
    <a href="#kandungan" className="sr focus:not-sr focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-gold focus:p-3 focus:text-navy">{t('skip')}</a>
    <div className="wrap flex min-h-[68px] items-center justify-between gap-3 lg:min-h-[78px]">
      <Link href={href('home', lang)}><Brand /></Link>
      <nav aria-label={t('menu')} className="hidden items-center gap-7 lg:flex">{items}{sw}{page !== 'book' && <Link href={href('book', lang)} className="btn btn-gold btn-sm">{t('book')}</Link>}</nav>
      <div className="flex items-center gap-1 lg:hidden">{sw}
        <button ref={btn} type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? t('close') : t('menu')} onClick={() => setOpen(!open)} className="grid size-11 place-items-center"><svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} /></svg></button></div>
    </div>
    {open && <nav id="menu" aria-label={t('menu')} className="wrap border-t border-white/15 pb-5 pt-2 text-lg lg:hidden">{items}</nav>}
  </header>;
}
export function Footer({ lang }: { lang: Lang }) {
  const t = T(lang), { Link, href, year } = useEnv();
  return <footer className="dark-zone bg-navy text-ivory"><div className="pucuk" aria-hidden />
    <div className="wrap band pb-10"><p className="max-w-[14ch] font-serif text-[clamp(44px,7vw,88px)] font-bold leading-[.98]">{t('close1')}</p><p className="mt-5 text-lg font-extrabold text-gold">{t('close2')}</p>
      <div className="mt-14 grid gap-10 border-t border-white/20 pt-10 md:grid-cols-[1.3fr_1fr_1fr]">
        <div><Brand small /><address className="mt-5 max-w-[34ch] not-italic opacity-90">{lang === 'ms' ? SITE.street : SITE.street_en}, {SITE.postcode} {SITE.city}, {SITE.state}.</address></div>
        <ul className="space-y-1"><li><a className="link inline-flex min-h-11 items-center" href={waLink(SITE.adminWa, generalMsg(lang))} target="_blank" rel="noopener noreferrer">{t('admin_klang')} {SITE.adminPhone}</a></li><li><a className="link inline-flex min-h-11 items-center" href={`https://wa.me/${SITE.founderWa}`} target="_blank" rel="noopener noreferrer">Pak Su Den {SITE.founderPhone}</a></li></ul>
        <ul className="space-y-1"><li><a className="link inline-flex min-h-11 items-center" href={SITE.brand} target="_blank" rel="noopener noreferrer">{t('brand_site')}</a></li><li><a className="link inline-flex min-h-11 items-center" href={SITE.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></li><li><Link className="link inline-flex min-h-11 items-center" href={href('privacy', lang)}>{t('privacy')}</Link></li></ul>
      </div><p className="mt-10 text-sm opacity-75">© {year} {SITE.name} {SITE.by}. {t('photo_credit')}.</p></div></footer>;
}
export function StickyBar({ lang }: { lang: Lang }) {
  const t = T(lang), { Link, href } = useEnv(), [typing, setTyping] = useState(false);
  // Bar disorok semasa menaip. Ia kembali lewat sedikit supaya tidak muncul di bawah jari dan menelan ketikan.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const inField = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
    const f = () => { clearTimeout(id); if (inField()) setTyping(true); else id = setTimeout(() => setTyping(inField()), 350); };
    addEventListener('focusin', f); addEventListener('focusout', f);
    return () => { clearTimeout(id); removeEventListener('focusin', f); removeEventListener('focusout', f); };
  }, []);
  if (typing) return null;
  return <><div className="h-[calc(76px+env(safe-area-inset-bottom))] bg-navy lg:hidden" /><div className="dark-zone fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2.5 border-t border-gold/40 bg-navy px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 text-ivory lg:hidden">
    <a className="btn btn-line px-3" href={waLink(SITE.adminWa, generalMsg(lang))} target="_blank" rel="noopener noreferrer">WhatsApp</a><Link className="btn btn-gold px-3" href={href('book', lang)}>{t('book')}</Link></div></>;
}

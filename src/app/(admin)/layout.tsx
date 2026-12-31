import '../fonts';
import type { ReactNode } from 'react';
export const metadata = { title: 'Panel Admin | Rest & Relax Klang', robots: { index: false, follow: false }, icons: { icon: '/brand/ikon.png' } };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="ms"><body>{children}</body></html>; }

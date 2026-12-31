import '../fonts';
import type { ReactNode } from 'react';
import { NextEnv } from '../../components/NextEnv';
export const viewport = { themeColor: '#081C30', width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="ms"><body><NextEnv year={new Date().getFullYear()}>{children}</NextEnv></body></html>; }

import { base } from '../lib/server/meta';
export default function sitemap() { return ['', '/tempah', '/privasi'].flatMap(p => ['', '/en'].map(l => ({ url: `${base()}${l}${p}`, alternates: { languages: { 'ms-MY': `${base()}${p}`, en: `${base()}/en${p}` } } }))); }

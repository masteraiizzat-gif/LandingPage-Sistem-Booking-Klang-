import { base } from '../lib/server/meta';
export default function robots() { return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }], sitemap: `${base()}/sitemap.xml` }; }

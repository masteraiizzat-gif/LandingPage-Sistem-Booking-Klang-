import { Home } from '../../components/Home';
import { getCatalog } from '../../lib/server/db';
import { localBusiness, meta } from '../../lib/server/meta';
export const revalidate = 60;
export const metadata = meta('home', 'ms');
export default async function Page() { const cat = await getCatalog(); return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: localBusiness(cat, 'ms') }} /><Home lang="ms" cat={cat} /></>; }

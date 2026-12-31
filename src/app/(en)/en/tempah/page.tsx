import { BookingPage } from '../../../../components/Booking';
import { configured, getCatalog, seedCatalog } from '../../../../lib/server/db';
import { meta } from '../../../../lib/server/meta';
export const dynamic = 'force-dynamic';
export const metadata = meta('book', 'en');
export default async function Page({ searchParams }: { searchParams: Promise<{ servis?: string | string[] }> }) {
  const { servis } = await searchParams, cat = await getCatalog().catch(() => null);
  return <BookingPage lang="en" cat={cat ?? seedCatalog()} configured={configured() && !!cat} initial={typeof servis === 'string' ? servis : undefined} />;
}

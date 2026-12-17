import { LandingPage } from '@/components/LandingPage';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const specs = buildLiveMissionSpecs();
  const subqOnline = getSubqConfig().configured;
  return <LandingPage specs={specs} subqOnline={subqOnline} />;
}

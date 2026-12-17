import { PitchDeckClient } from '@/components/PitchDeckClient';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function PitchPage() {
  const specs = buildLiveMissionSpecs();
  const subqOnline = getSubqConfig().configured;
  return <PitchDeckClient specs={specs} subqOnline={subqOnline} />;
}

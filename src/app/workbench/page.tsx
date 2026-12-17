import { WorkbenchClient } from '@/components/WorkbenchClient';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default async function WorkbenchPage({
  searchParams,
}: {
  searchParams: Promise<{ mission?: string }>;
}) {
  const resolved = await searchParams;
  const specs = buildLiveMissionSpecs();
  const subqOnline = getSubqConfig().configured;

  return <WorkbenchClient specs={specs} subqOnline={subqOnline} initialMissionId={resolved?.mission} />;
}

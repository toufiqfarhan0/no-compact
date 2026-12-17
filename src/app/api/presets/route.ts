import { NextResponse } from 'next/server';
import { AGENT_MISSIONS } from '@/lib/missions';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    presets: AGENT_MISSIONS.map((m) => ({
      id: m.id,
      title: m.title,
      domain: m.domain,
      summary: m.summary,
      fileCount: m.files.length,
      constraintCount: m.pinnedConstraints.length,
      stepCount: m.stepPrompts.length,
      stepPrompts: m.stepPrompts,
    })),
  });
}

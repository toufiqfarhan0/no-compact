import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { GET as presetsGet } from '@/app/api/presets/route';
import { POST as startPost } from '@/app/api/harness/start/route';
import { POST as stepPost } from '@/app/api/harness/step/route';

describe('NoCompact API live-only & isolation checks', () => {
  it('returns zeroCompaction=true & liveOnly=true without key exposure', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.liveOnly).toBe(true);
    expect(json.zeroCompaction).toBe(true);
    expect(JSON.stringify(json)).not.toContain('sk-proj-');
  });

  it('lists 3 multi-step coding missions', async () => {
    const res = await presetsGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { presets: Array<{ id: string }> };
    expect(json.presets).toHaveLength(3);
  });

  it('rejects demoOnly=true & replay_ mission IDs with 400', async () => {
    const r1 = await startPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missionId: 'ledger-idempotency-refactor', demoOnly: true }),
      }),
    );
    expect(r1.status).toBe(400);

    const r2 = await startPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missionId: 'replay_mock_1' }),
      }),
    );
    expect(r2.status).toBe(400);
  });

  it('blocks unauthorized harness steps (403)', async () => {
    const res = await stepPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId: 'ledger-idempotency-refactor',
          previousResponseId: 'resp_unowned_999999',
          ownershipToken: 'bad_sig',
          stepIndex: 2,
          prompt: 'Step 2 mutation',
        }),
      }),
    );
    expect(res.status).toBe(403);
  });
});

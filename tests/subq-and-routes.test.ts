import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as startPost } from '@/app/api/harness/start/route';
import { POST as stepPost } from '@/app/api/harness/step/route';
import { HARNESS_BUDGET_CAP } from '@/lib/ledger-state.mjs';
import { getMissionPresetById } from '@/lib/missions';
import {
  getSubqConfig,
  runUncompactedTurnWithSavant,
  verifyMutationWithSnapGate,
} from '@/lib/subq-client';

function makeSseResponse(events: unknown[]): Response {
  const payload = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');
  return new Response(payload, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('NoCompact SubQ client, Snap gate fail-closed ceiling, and /api/harness guards', () => {
  const origKey = process.env.SUBQ_API_KEY;
  const origSecret = process.env.SESSION_SECRET;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (origKey === undefined) delete process.env.SUBQ_API_KEY;
    else process.env.SUBQ_API_KEY = origKey;
    if (origSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = origSecret;
  });

  it('rejects >60KB UTF-8 extraContext and pre-SubQ HARNESS_BUDGET_CAP overflow', async () => {
    process.env.SUBQ_API_KEY = 'sk-proj-vitest-live-mock-key-123456';
    process.env.SESSION_SECRET = 'vitest-session-secret-0123456789';

    // > 61,440 bytes extraContext fails closed with 413
    const hugeCtxReq = new NextRequest('http://127.0.0.1:3000/api/harness/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        missionId: 'ledger-idempotency-refactor',
        extraContext: 'é'.repeat(35_000),
      }),
    });
    expect((await startPost(hugeCtxReq)).status).toBe(413);

    // Pre-SubQ usedTokensSoFar >= HARNESS_BUDGET_CAP fails closed with 400 after ownership check
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/systemone')) {
          return new Response(JSON.stringify({ answers: { preserves_all_pinned_invariants: { prob_yes: 0.96 } } }), { status: 200 });
        }
        return makeSseResponse([
          {
            type: 'response.completed',
            response: {
              id: 'resp_nc_start_mock_001',
              output_text: JSON.stringify({
                reasoningSummary: 'Release pool in finally.',
                targetFile: 'src/settlement/idempotency.ts',
                proposedUnifiedDiff: '@@ -1,2 +1,2 @@\n-bad\n+good',
                constraintsReferencedFromStep1: ['C1', 'C2'],
                linearTokenNote: 'Zero compaction',
              }),
              usage: { input_tokens: 700, output_tokens: 200 },
            },
          },
        ]);
      }),
    );

    const startRes = await startPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId: 'ledger-idempotency-refactor',
          extraContext: 'CHROME-TRACE: POST /api/reconcile-batch 504',
          reasoningEffort: 'low',
        }),
      }),
    );
    expect(startRes.status).toBe(200);
    const cookie = startRes.headers.get('set-cookie')?.split(';')[0] ?? '';
    const startJson = (await startRes.json()) as {
      responseId: string;
      ownershipToken: string;
      ledgerState: { compactedTurns: number };
    };
    expect(startJson.ledgerState.compactedTurns).toBe(0);

    // Budget overflow on /api/harness/step rejects cleanly (400) before calling SubQ
    const overflowStep = await stepPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          missionId: 'ledger-idempotency-refactor',
          previousResponseId: startJson.responseId,
          ownershipToken: startJson.ownershipToken,
          usedTokensSoFar: HARNESS_BUDGET_CAP,
          stepIndex: 2,
          prompt: 'Step 2 should fail closed before SubQ',
        }),
      }),
    );
    expect(overflowStep.status).toBe(400);

    // Valid Step 2 succeeds with 200 and preserves compactedTurns === 0
    const okStep = await stepPost(
      new NextRequest('http://127.0.0.1:3000/api/harness/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          missionId: 'ledger-idempotency-refactor',
          previousResponseId: startJson.responseId,
          ownershipToken: startJson.ownershipToken,
          usedTokensSoFar: 900,
          stepIndex: 2,
          prompt: 'Wire retryWorker cleanly.',
        }),
      }),
    );
    expect(okStep.status).toBe(200);
  });

  it('surfaces SSE error events and fails closed when proposed diff exceeds 32KB Snap inspection bound', async () => {
    process.env.SUBQ_API_KEY = 'sk-proj-vitest-live-mock-key-123456';
    const cfg = getSubqConfig();
    const mission = getMissionPresetById('ledger-idempotency-refactor')!;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(makeSseResponse([{ type: 'error', error: { message: 'Model capacity busy' } }])),
    );
    const err = await runUncompactedTurnWithSavant({ mission, prompt: 'Test', reasoningEffort: 'low' }, cfg);
    expect(err.ok).toBe(false);
    if (!err.ok) expect(err.error).toContain('Model capacity busy');

    const oversized = await verifyMutationWithSnapGate(
      mission.pinnedConstraints,
      {
        reasoningSummary: 'Huge diff',
        targetFile: 'src/settlement/idempotency.ts',
        proposedUnifiedDiff: '+' + 'x'.repeat(33_000),
        constraintsReferencedFromStep1: ['C1'],
        linearTokenNote: 'full',
      },
      cfg,
    );
    expect(oversized.ok).toBe(true);
    if (oversized.ok) {
      expect(oversized.data.passed).toBe(false);
      expect(oversized.data.rationale).toContain('32KB');
    }
  });
});

import { NextRequest, NextResponse } from 'next/server';
import { appendUncompactedTurn, createLedgerState, HARNESS_BUDGET_CAP } from '@/lib/ledger-state.mjs';
import { computeCompactionComparison, getMissionPresetById } from '@/lib/missions';
import {
  checkRateLimit,
  createOwnershipToken,
  getClientRateKey,
  isValidSubqId,
  SESSION_COOKIE_NAME,
  verifyOwnershipTokenClaims,
  verifySignedSessionCookie,
} from '@/lib/session-auth';
import { createNdjsonStreamResponse, wantsNdjsonStream } from '@/lib/ndjson-stream';
import { getSubqConfig, runUncompactedTurnWithSavant, verifyMutationWithSnapGate } from '@/lib/subq-client';
import type { HarnessTurnResult } from '@/types/nocompact';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_STEP_BODY_BYTES = 64_000;

export async function POST(req: NextRequest) {
  if (!checkRateLimit(`nc-step:${getClientRateKey(req)}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  const contentLen = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLen) && contentLen > MAX_STEP_BODY_BYTES) {
    return NextResponse.json({ error: 'Step payload exceeds 64 KB limit.' }, { status: 413 });
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Unable to read request body.' }, { status: 400 });
  }
  if (Buffer.byteLength(rawText, 'utf8') > MAX_STEP_BODY_BYTES) {
    return NextResponse.json({ error: 'Step payload exceeds 64 KB limit.' }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: 'Expected JSON object body.' }, { status: 400 });
  }
  const body = raw as Record<string, unknown>;

  const previousResponseId = typeof body.previousResponseId === 'string' ? body.previousResponseId.trim() : '';
  const missionId = typeof body.missionId === 'string' ? body.missionId : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1200) : '';

  if (!previousResponseId || !prompt) {
    return NextResponse.json({ error: 'previousResponseId and prompt are required.' }, { status: 400 });
  }

  const sessionId = verifySignedSessionCookie(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  const claims = verifyOwnershipTokenClaims(body.ownershipToken, previousResponseId, sessionId);
  if (!claims) {
    return NextResponse.json({ error: 'Unauthorized harness step ownership token.' }, { status: 403 });
  }
  const stepIndex = claims.stepIndex + 1;
  const prevUsed = claims.usedTokensSoFar;
  if (prevUsed >= HARNESS_BUDGET_CAP) {
    return NextResponse.json({ error: 'Turn exceeds zero-compaction window budget.' }, { status: 400 });
  }

  const mission = getMissionPresetById(missionId);
  if (!mission) {
    return NextResponse.json({ error: 'Unknown missionId.' }, { status: 404 });
  }

  const config = getSubqConfig();
  if (!config.configured) {
    return NextResponse.json({ error: 'SUBQ_API_KEY is not configured.' }, { status: 503 });
  }

  const effort = body.reasoningEffort === 'high' ? 'high' : body.reasoningEffort === 'low' ? 'low' : 'medium';

  const execute = async (
    emitStatus?: (message: string) => void,
  ): Promise<{ status: number; body: Record<string, unknown> }> => {
    emitStatus?.(`Step ${stepIndex}: Chaining SubQ Savant 1.4 via previous_response_id...`);
    const savantRes = await runUncompactedTurnWithSavant(
      {
        mission,
        prompt,
        previousResponseId,
        reasoningEffort: effort,
      },
      config,
      req.signal,
    );
    if (!savantRes.ok) {
      return { status: 502, body: { error: savantRes.error } };
    }
    if (!isValidSubqId(savantRes.data.responseId)) {
      return { status: 502, body: { error: 'SubQ Savant returned invalid responseId.' } };
    }

    emitStatus?.(`Step ${stepIndex}: Running SubQ Snap safety gate against pinned rules...`);
    const snapRes = await verifyMutationWithSnapGate(
      mission.pinnedConstraints,
      savantRes.data.agentStep,
      config,
      req.signal,
    );
    if (!snapRes.ok) {
      return { status: 502, body: { error: snapRes.error } };
    }

    // Subtract cached KV prefix tokens so linear ledger tracks incremental context without quadratic double-counting
    const uncachedTurnTokens = Math.max(
      1,
      Math.round((savantRes.data.usage.totalTokens || 400) - (savantRes.data.usage.cachedTokens || 0)),
    );
    let ledger = createLedgerState(HARNESS_BUDGET_CAP);
    try {
      if (prevUsed > 0) ledger = appendUncompactedTurn(ledger, prevUsed);
      ledger = appendUncompactedTurn(ledger, uncachedTurnTokens);
    } catch (err) {
      return { status: 400, body: { error: (err as Error).message } };
    }

    const nextOwnershipToken = createOwnershipToken(savantRes.data.responseId, sessionId!, {
      stepIndex,
      usedTokensSoFar: ledger.usedTokens,
    });
    const turn: HarnessTurnResult = {
      stepIndex,
      prompt,
      responseId: savantRes.data.responseId,
      agentStep: savantRes.data.agentStep,
      snapGate: snapRes.data,
      compactionComparison: computeCompactionComparison(mission.pinnedConstraints, stepIndex, snapRes.data.passed),
      usage: savantRes.data.usage,
    };

    return {
      status: 200,
      body: {
        ok: true,
        ownershipToken: nextOwnershipToken,
        ledgerState: {
          ...ledger,
          preservedTurns: stepIndex,
        },
        turn,
      },
    };
  };

  if (wantsNdjsonStream(req)) {
    return createNdjsonStreamResponse(execute, { signal: req.signal });
  }

  const out = await execute();
  return NextResponse.json(out.body, { status: out.status });
}

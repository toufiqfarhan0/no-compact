import { NextRequest, NextResponse } from 'next/server';
import { appendUncompactedTurn, createLedgerState, HARNESS_BUDGET_CAP } from '@/lib/ledger-state.mjs';
import { computeCompactionComparison, getMissionPresetById } from '@/lib/missions';
import {
  checkRateLimit,
  createOwnershipToken,
  getClientRateKey,
  SESSION_COOKIE_NAME,
  verifyOwnershipToken,
  verifySignedSessionCookie,
} from '@/lib/session-auth';
import { getSubqConfig, runUncompactedTurnWithSavant, verifyMutationWithSnapGate } from '@/lib/subq-client';
import type { HarnessTurnResult } from '@/types/nocompact';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  if (!checkRateLimit(`nc-step:${getClientRateKey(req)}`, 20, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: 'Expected JSON object body.' }, { status: 400 });
  }
  const body = raw as Record<string, unknown>;

  const previousResponseId = typeof body.previousResponseId === 'string' ? body.previousResponseId.trim() : '';
  const missionId = typeof body.missionId === 'string' ? body.missionId : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const stepIndex =
    typeof body.stepIndex === 'number' && Number.isFinite(body.stepIndex) && body.stepIndex >= 2 && body.stepIndex <= 500
      ? Math.round(body.stepIndex)
      : 2;

  if (!previousResponseId || !prompt) {
    return NextResponse.json({ error: 'previousResponseId and prompt are required.' }, { status: 400 });
  }

  const sessionId = verifySignedSessionCookie(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!verifyOwnershipToken(body.ownershipToken, previousResponseId, sessionId)) {
    return NextResponse.json({ error: 'Unauthorized harness step ownership token.' }, { status: 403 });
  }

  const mission = getMissionPresetById(missionId);
  if (!mission) {
    return NextResponse.json({ error: `Unknown missionId: ${missionId}` }, { status: 404 });
  }

  const config = getSubqConfig();
  if (!config.configured) {
    return NextResponse.json({ error: 'SUBQ_API_KEY is not configured.' }, { status: 503 });
  }

  const prevUsed =
    typeof body.usedTokensSoFar === 'number' && Number.isInteger(body.usedTokensSoFar) && body.usedTokensSoFar >= 0
      ? body.usedTokensSoFar
      : 0;
  if (prevUsed >= HARNESS_BUDGET_CAP) {
    return NextResponse.json({ error: 'Turn exceeds zero-compaction window budget.' }, { status: 400 });
  }

  const effort = body.reasoningEffort === 'high' ? 'high' : body.reasoningEffort === 'low' ? 'low' : 'medium';

  const savantRes = await runUncompactedTurnWithSavant(
    {
      mission,
      prompt: prompt.slice(0, 1200),
      previousResponseId,
      reasoningEffort: effort,
    },
    config,
    req.signal,
  );
  if (!savantRes.ok) {
    return NextResponse.json({ error: savantRes.error }, { status: 502 });
  }

  const snapRes = await verifyMutationWithSnapGate(
    mission.pinnedConstraints,
    savantRes.data.agentStep,
    config,
    req.signal,
  );
  if (!snapRes.ok) {
    return NextResponse.json({ error: snapRes.error }, { status: 502 });
  }

  const turnTokens = Math.max(1, Math.round(savantRes.data.usage.totalTokens || 400));
  let ledger = createLedgerState(HARNESS_BUDGET_CAP);
  try {
    if (prevUsed > 0) ledger = appendUncompactedTurn(ledger, prevUsed);
    ledger = appendUncompactedTurn(ledger, turnTokens);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }

  const nextOwnershipToken = createOwnershipToken(savantRes.data.responseId, sessionId!);
  const turn: HarnessTurnResult = {
    stepIndex,
    prompt,
    responseId: savantRes.data.responseId,
    agentStep: savantRes.data.agentStep,
    snapGate: snapRes.data,
    compactionComparison: computeCompactionComparison(mission.pinnedConstraints, stepIndex, snapRes.data.passed),
    usage: savantRes.data.usage,
  };

  return NextResponse.json({
    ok: true,
    ownershipToken: nextOwnershipToken,
    ledgerState: {
      ...ledger,
      preservedTurns: stepIndex,
    },
    turn,
  });
}

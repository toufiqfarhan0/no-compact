import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { appendUncompactedTurn, createLedgerState, HARNESS_BUDGET_CAP } from '@/lib/ledger-state.mjs';
import { computeCompactionComparison, getMissionPresetById } from '@/lib/missions';
import {
  checkRateLimit,
  createOwnershipToken,
  createSignedSession,
  getClientRateKey,
  isValidSubqId,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySignedSessionCookie,
} from '@/lib/session-auth';
import { getSubqConfig, runUncompactedTurnWithSavant, verifyMutationWithSnapGate } from '@/lib/subq-client';
import type { LiveHarnessInitResult } from '@/types/nocompact';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_START_BODY_BYTES = 512_000;

export async function POST(req: NextRequest) {
  if (!checkRateLimit(`nc-start:${getClientRateKey(req)}`, 12, 60_000)) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  const contentLen = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLen) && contentLen > MAX_START_BODY_BYTES) {
    return NextResponse.json({ error: 'Request payload exceeds 512 KB limit.' }, { status: 413 });
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Unable to read request body.' }, { status: 400 });
  }
  if (Buffer.byteLength(rawText, 'utf8') > MAX_START_BODY_BYTES) {
    return NextResponse.json({ error: 'Request payload exceeds 512 KB limit.' }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: 'Expected JSON object request body.' }, { status: 400 });
  }
  const body = raw as Record<string, unknown>;

  if (body.demoOnly === true || (typeof body.missionId === 'string' && body.missionId.startsWith('replay_'))) {
    return NextResponse.json(
      { error: 'Cached or replay-only execution is disabled. NoCompact executes live SubQ harness turns only.' },
      { status: 400 },
    );
  }

  const config = getSubqConfig();
  if (!config.configured) {
    return NextResponse.json({ error: 'SUBQ_API_KEY is not configured.' }, { status: 503 });
  }

  const missionId = typeof body.missionId === 'string' ? body.missionId : '';
  const mission = getMissionPresetById(missionId);
  if (!mission) {
    return NextResponse.json({ error: 'Unknown mission preset ID.' }, { status: 404 });
  }

  const prompt =
    typeof body.prompt === 'string' && body.prompt.trim()
      ? body.prompt.trim().slice(0, 1200)
      : mission.stepPrompts[0]!;
  const extraContext =
    typeof body.extraContext === 'string' && body.extraContext.trim()
      ? body.extraContext.trim()
      : undefined;
  if (extraContext && Buffer.byteLength(extraContext, 'utf8') > 61_440) {
    return NextResponse.json({ error: 'extraContext exceeds 60 KB byte ceiling.' }, { status: 413 });
  }
  const effort = body.reasoningEffort === 'high' ? 'high' : body.reasoningEffort === 'low' ? 'low' : 'medium';

  const savantRes = await runUncompactedTurnWithSavant(
    { mission, prompt, extraContext, reasoningEffort: effort },
    config,
    req.signal,
  );
  if (!savantRes.ok) {
    return NextResponse.json({ error: savantRes.error }, { status: 502 });
  }

  if (!isValidSubqId(savantRes.data.responseId)) {
    return NextResponse.json({ error: 'SubQ Savant returned invalid responseId.' }, { status: 502 });
  }

  const snapGateRes = await verifyMutationWithSnapGate(
    mission.pinnedConstraints,
    savantRes.data.agentStep,
    config,
    req.signal,
  );
  if (!snapGateRes.ok) {
    return NextResponse.json({ error: snapGateRes.error }, { status: 502 });
  }

  const turnTokens = Math.max(1, Math.round(savantRes.data.usage.totalTokens || 400));
  let ledger = createLedgerState(HARNESS_BUDGET_CAP);
  try {
    ledger = appendUncompactedTurn(ledger, turnTokens);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }

  const existingSession = verifySignedSessionCookie(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  const newSession = existingSession ? null : createSignedSession();
  const activeSession = existingSession ?? newSession!.sessionId;
  const ownershipToken = createOwnershipToken(savantRes.data.responseId, activeSession, {
    stepIndex: 1,
    usedTokensSoFar: ledger.usedTokens,
  });

  const result: LiveHarnessInitResult = {
    runId: `nc_${randomUUID().slice(0, 8)}`,
    mode: 'live-subq',
    missionTitle: mission.title,
    responseId: savantRes.data.responseId,
    ownershipToken,
    ledgerState: ledger,
    firstTurn: {
      stepIndex: 1,
      prompt,
      responseId: savantRes.data.responseId,
      agentStep: savantRes.data.agentStep,
      snapGate: snapGateRes.data,
      compactionComparison: computeCompactionComparison(mission.pinnedConstraints, 1, snapGateRes.data.passed),
      usage: savantRes.data.usage,
    },
  };

  const res = NextResponse.json(result);
  if (newSession) {
    res.cookies.set(SESSION_COOKIE_NAME, newSession.cookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
  return res;
}

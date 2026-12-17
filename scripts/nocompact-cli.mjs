#!/usr/bin/env node
/**
 * NoCompact CLI — Run a zero-compaction stateful coding agent session via SubQ Savant 1.4 + Snap 1.3
 * Usage:
 *   node scripts/nocompact-cli.mjs --mission ledger-idempotency-refactor
 */
const args = process.argv.slice(2);
const i = args.indexOf('--mission');
const missionId = i >= 0 && args[i + 1] ? args[i + 1] : 'ledger-idempotency-refactor';
const baseUrl = (process.env.NOCOMPACT_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');

async function parseJsonSafe(res, label) {
  const raw = await res.text();
  let json = {};
  try {
    json = raw ? JSON.parse(raw) : {};
  } catch {
    console.error(`${label} failed (HTTP ${res.status}) with non-JSON body.`);
    process.exit(1);
  }
  if (!res.ok) {
    console.error(`${label} failed (${res.status}):`, json);
    process.exit(1);
  }
  return json;
}

async function main() {
  const startRes = await fetch(`${baseUrl}/api/harness/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Connection: 'close' },
    body: JSON.stringify({ missionId, reasoningEffort: 'low' }),
  });
  const startJson = await parseJsonSafe(startRes, 'Start');
  const cookie = startRes.headers.get('set-cookie')?.split(';')[0] ?? '';

  const presetsRes = await fetch(`${baseUrl}/api/presets`, { headers: { Connection: 'close' } });
  const presetsJson = presetsRes.ok ? await presetsRes.json() : { presets: [] };
  const missionMeta = (presetsJson.presets || []).find((m) => m.id === missionId);
  const step2Prompt =
    missionMeta?.stepPrompts?.[1] ||
    'Proceed to Step 2 while strictly preserving every Step-1/Step-2 invariant verbatim.';

  const stepRes = await fetch(`${baseUrl}/api/harness/step`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Connection: 'close' },
    body: JSON.stringify({
      missionId,
      previousResponseId: startJson.responseId,
      ownershipToken: startJson.ownershipToken,
      stepIndex: 2,
      prompt: step2Prompt,
      reasoningEffort: 'low',
    }),
  });
  const stepJson = await parseJsonSafe(stepRes, 'Step 2');

  console.log(
    JSON.stringify(
      {
        runId: startJson.runId,
        compactedTurns: stepJson.ledgerState.compactedTurns,
        usedTokens: stepJson.ledgerState.usedTokens,
        step1Target: startJson.firstTurn.agentStep.targetFile,
        step1SnapGatePassed: startJson.firstTurn.snapGate.passed,
        step2Target: stepJson.turn.agentStep.targetFile,
        step2CachedTokens: stepJson.turn.usage.cachedTokens,
        step2SnapGatePassed: stepJson.turn.snapGate.passed,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

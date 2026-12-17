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

async function main() {
  const startRes = await fetch(`${baseUrl}/api/harness/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ missionId, reasoningEffort: 'low' }),
  });
  const startJson = await startRes.json();
  if (!startRes.ok) {
    console.error(`Start failed (${startRes.status}):`, startJson);
    process.exit(1);
  }
  const cookie = startRes.headers.get('set-cookie')?.split(';')[0] ?? '';

  const presetsRes = await fetch(`${baseUrl}/api/presets`);
  const presetsJson = presetsRes.ok ? await presetsRes.json() : { presets: [] };
  const missionMeta = (presetsJson.presets || []).find((m) => m.id === missionId);
  const step2Prompt =
    missionMeta?.stepPrompts?.[1] ||
    'Proceed to Step 2 while strictly preserving every Step-1/Step-2 invariant verbatim.';

  const stepRes = await fetch(`${baseUrl}/api/harness/step`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      missionId,
      previousResponseId: startJson.responseId,
      ownershipToken: startJson.ownershipToken,
      usedTokensSoFar: startJson.ledgerState?.usedTokens ?? 0,
      stepIndex: 2,
      prompt: step2Prompt,
      reasoningEffort: 'low',
    }),
  });
  const stepJson = await stepRes.json();
  if (!stepRes.ok) {
    console.error(`Step 2 failed (${stepRes.status}):`, stepJson);
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        runId: startJson.runId,
        compactedTurns: startJson.ledgerState.compactedTurns,
        step1Target: startJson.firstTurn.agentStep.targetFile,
        step1SnapGatePassed: startJson.firstTurn.snapGate.passed,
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

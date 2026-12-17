import assert from 'node:assert/strict';

const BASE = process.env.NOCOMPACT_URL || 'http://127.0.0.1:3000';

async function fetchJson(path, init = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const headers = new Headers(init.headers || {});
      headers.set('Connection', 'close');
      const res = await fetch(`${BASE}${path}`, { ...init, headers });
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null, cookie: res.headers.get('set-cookie') };
    } catch (err) {
      if (attempt === 0 && (err?.cause?.code === 'ECONNRESET' || err?.name === 'TypeError')) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      throw err;
    }
  }
  throw new Error(`fetchJson failed for ${path}`);
}

async function run() {
  console.log(`Running NoCompact Live-Only E2E verification against ${BASE}...`);
  for (const route of ['/', '/workbench', '/how-it-works', '/pipeline', '/pitch', '/icon.svg']) {
    const r = await fetch(`${BASE}${route}`);
    assert.equal(r.status, 200, `GET ${route} failed (${r.status})`);
  }

  const health = await fetchJson('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.liveOnly, true);
  assert.equal(health.json.zeroCompaction, true);
  assert.equal(health.json.subqConfigured, true, 'SUBQ_API_KEY must be active for live E2E');

  const demoReject = await fetchJson('/api/harness/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ missionId: 'ledger-idempotency-refactor', demoOnly: true }),
  });
  assert.equal(demoReject.status, 400, 'demoOnly=true must fail closed with 400');

  // Step 1 live harness call (SubQ Savant + Snap safety gate)
  const start = await fetchJson('/api/harness/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ missionId: 'ledger-idempotency-refactor', reasoningEffort: 'low' }),
  });
  assert.equal(start.status, 200, `Harness start failed: ${JSON.stringify(start.json)}`);
  assert.equal(start.json.ledgerState.compactedTurns, 0, 'Zero-compaction invariant violated');
  assert.ok(start.json.firstTurn.agentStep.proposedUnifiedDiff.length > 10, 'Expected proposed diff');
  console.log(
    `PASS  Step 1 live run (${start.json.firstTurn.usage.inputTokens} tok, Snap gate passed=${start.json.firstTurn.snapGate.passed})`,
  );

  // Unauthorized cross-session check
  const forged = await fetchJson('/api/harness/step', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      missionId: 'ledger-idempotency-refactor',
      previousResponseId: start.json.responseId,
      ownershipToken: start.json.ownershipToken,
      stepIndex: 2,
      prompt: 'Tampered cookie check',
    }),
  });
  assert.equal(forged.status, 403, 'Missing session cookie must fail closed with 403');

  // Authorized Step 2 over previous_response_id
  const cookiePair = start.cookie?.split(';')[0] ?? '';
  const step2 = await fetchJson('/api/harness/step', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
    body: JSON.stringify({
      missionId: 'ledger-idempotency-refactor',
      previousResponseId: start.json.responseId,
      ownershipToken: start.json.ownershipToken,
      stepIndex: 2,
      prompt: 'Now harden retry backoff without dropping C1 or C2 from Step 1.',
      reasoningEffort: 'low',
    }),
  });
  assert.equal(step2.status, 200, `Step 2 failed: ${JSON.stringify(step2.json)}`);
  assert.ok(step2.json.turn.stepIndex === 2);
  assert.equal(step2.json.ledgerState.compactedTurns, 0, 'Step 2 violated zero-compaction invariant');
  console.log(
    `PASS  Step 2 live previous_response_id turn (cached=${step2.json.turn.usage.cachedTokens} tok, Snap passed=${step2.json.turn.snapGate.passed})`,
  );
  console.log('ALL NOCOMPACT LIVE-ONLY E2E CHECKS PASSED');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

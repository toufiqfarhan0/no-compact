import assert from 'node:assert/strict';
import http2 from 'node:http2';

const BASE = process.env.NOCOMPACT_URL || 'http://127.0.0.1:3000';

function parseResponsePayload(text, httpStatus) {
  if (!text) return { status: httpStatus, json: null };
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const clean = lines[i].startsWith('data:') ? lines[i].slice(5).trim() : lines[i];
    if (!clean || clean === '[DONE]') continue;
    try {
      const parsed = JSON.parse(clean);
      if (parsed && parsed.type === 'result' && 'body' in parsed) {
        return { status: parsed.status ?? httpStatus, json: parsed.body };
      }
      if (lines.length === 1) return { status: httpStatus, json: parsed };
    } catch {}
  }
  return { status: httpStatus, json: JSON.parse(text) };
}

function h2Json(urlStr, method, headers, bodyStr) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const client = http2.connect(u.origin);
    const pingTimer = setInterval(() => {
      if (!client.closed && !client.destroyed) {
        try { client.ping(() => {}); } catch {}
      }
    }, 20_000);
    const cleanup = () => {
      clearInterval(pingTimer);
      try { client.close(); } catch {}
    };
    client.on('error', (e) => { cleanup(); reject(e); });
    const h2Hdrs = {};
    for (const [k, v] of Object.entries(headers || {})) {
      if (k.toLowerCase() !== 'connection') h2Hdrs[k.toLowerCase()] = v;
    }
    const req = client.request({ ':method': method, ':path': `${u.pathname}${u.search}`, ...h2Hdrs });
    let status = 0;
    let cookie = null;
    const chunks = [];
    req.on('response', (hdrs) => {
      status = Number(hdrs[':status'] || 0);
      const sc = hdrs['set-cookie'];
      cookie = Array.isArray(sc) ? sc[0] : (sc ?? null);
    });
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      cleanup();
      const text = Buffer.concat(chunks).toString('utf8');
      const parsed = parseResponsePayload(text, status);
      resolve({ status: parsed.status, json: parsed.json, cookie });
    });
    req.on('error', (e) => { cleanup(); reject(e); });
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

async function fetchJson(path, init = {}) {
  const url = `${BASE}${path}`;
  if (url.startsWith('https://')) {
    const rawHeaders = {};
    if (init.headers) {
      new Headers(init.headers).forEach((v, k) => {
        rawHeaders[k] = v;
      });
    }
    return h2Json(url, init.method || 'GET', rawHeaders, typeof init.body === 'string' ? init.body : undefined);
  }
  const headers = new Headers(init.headers || {});
  headers.set('Connection', 'close');
  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  const parsed = parseResponsePayload(text, res.status);
  return { status: parsed.status, json: parsed.json, cookie: res.headers.get('set-cookie') };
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
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/x-ndjson, application/json' },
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
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/x-ndjson, application/json', Cookie: cookiePair },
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

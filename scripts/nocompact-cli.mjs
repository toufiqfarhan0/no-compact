#!/usr/bin/env node
/**
 * NoCompact CLI — Run a zero-compaction stateful coding agent session via SubQ Savant 1.4 + Snap 1.3
 * Usage:
 *   node scripts/nocompact-cli.mjs --mission ledger-idempotency-refactor
 */
import http2 from 'node:http2';

const args = process.argv.slice(2);
const i = args.indexOf('--mission');
const missionId = i >= 0 && args[i + 1] ? args[i + 1] : 'ledger-idempotency-refactor';
const baseUrl = (process.env.NOCOMPACT_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');

function unwrapNdjsonOrJson(raw, httpStatus) {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let idx = lines.length - 1; idx >= 0; idx -= 1) {
    const clean = lines[idx].startsWith('data:') ? lines[idx].slice(5).trim() : lines[idx];
    if (!clean || clean === '[DONE]') continue;
    try {
      const parsed = JSON.parse(clean);
      if (parsed && parsed.type === 'result' && 'body' in parsed) {
        return { status: parsed.status ?? httpStatus, json: parsed.body };
      }
      if (lines.length === 1) {
        return { status: httpStatus, json: parsed };
      }
    } catch {
      // Ignore malformed trailing heartbeat
    }
  }
  return null;
}

async function parseJsonSafe(res, label) {
  const raw = await res.text();
  const unwrapped = unwrapNdjsonOrJson(raw, res.status);
  if (!unwrapped) {
    console.error(`${label} failed (HTTP ${res.status}) with non-JSON body.`);
    process.exit(1);
  }
  if (unwrapped.status < 200 || unwrapped.status >= 300) {
    console.error(`${label} failed (${unwrapped.status}):`, unwrapped.json);
    process.exit(1);
  }
  return unwrapped.json;
}

function requestHttpsHttp2(urlStr, method, headers, bodyStr) {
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
    client.on('error', (err) => { cleanup(); reject(err); });
    const h2Hdrs = {};
    for (const [k, v] of Object.entries(headers || {})) {
      if (k.toLowerCase() !== 'connection') h2Hdrs[k.toLowerCase()] = v;
    }
    const req = client.request({ ':method': method, ':path': `${u.pathname}${u.search}`, ...h2Hdrs });
    let status = 0;
    let setCookie = '';
    const chunks = [];
    req.on('response', (h) => {
      status = Number(h[':status'] || 0);
      const sc = h['set-cookie'];
      setCookie = Array.isArray(sc) ? sc[0] : (sc || '');
    });
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      cleanup();
      const raw = Buffer.concat(chunks).toString('utf8');
      resolve({
        ok: status >= 200 && status < 300,
        status,
        cookieHeader: setCookie,
        text: async () => raw,
        json: async () => (raw ? JSON.parse(raw) : {}),
      });
    });
    req.on('error', (err) => { cleanup(); reject(err); });
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

async function fetchWithTransport(url, init = {}) {
  if (url.startsWith('https://')) {
    return requestHttpsHttp2(
      url,
      init.method || 'GET',
      init.headers || {},
      typeof init.body === 'string' ? init.body : undefined,
    );
  }
  const res = await fetch(url, init);
  return {
    ok: res.ok,
    status: res.status,
    cookieHeader: res.headers.get('set-cookie') ?? '',
    text: () => res.text(),
    json: () => res.json(),
  };
}

async function main() {
  const startRes = await fetchWithTransport(`${baseUrl}/api/harness/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/x-ndjson, application/json' },
    body: JSON.stringify({ missionId, reasoningEffort: 'low' }),
  });
  const startJson = await parseJsonSafe(startRes, 'Start');
  const cookie = startRes.cookieHeader.split(';')[0] ?? '';

  const presetsRes = await fetchWithTransport(`${baseUrl}/api/presets`);
  const presetsJson = presetsRes.ok ? await presetsRes.json() : { presets: [] };
  const missionMeta = (presetsJson.presets || []).find((m) => m.id === missionId);
  const step2Prompt =
    missionMeta?.stepPrompts?.[1] ||
    'Proceed to Step 2 while strictly preserving every Step-1/Step-2 invariant verbatim.';

  const stepRes = await fetchWithTransport(`${baseUrl}/api/harness/step`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/x-ndjson, application/json', Cookie: cookie },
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

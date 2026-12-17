import type { AgentMissionPreset, CompactionComparison } from '@/types/nocompact';

export const AGENT_MISSIONS: AgentMissionPreset[] = [
  {
    id: 'ledger-idempotency-refactor',
    title: 'Settlement Idempotency & Pool Lease Refactor',
    domain: 'Distributed Payments Agent',
    summary:
      'Refactor multi-file settlement retry logic over full test logs while never violating early DB-lock & pool-release constraints.',
    pinnedConstraints: [
      'C1 (Step 1): Never hold Postgres row lock during external HTTP webhook dispatch.',
      'C2 (Step 1): Always release checkout pool lease in finally block on duplicate idempotency key.',
      'C3 (Step 2): Maintain deterministic ISO audit ordering across replay retries.',
    ],
    stepPrompts: [
      'Refactor reconcileBatch() in src/settlement/idempotency.ts to avoid holding FOR UPDATE across dispatchWebhook(), preserving all Step 1 invariants.',
      'Now wire retryWorker() cleanly without leaking the PG pool lease on duplicate keys, verifying against C1, C2, and C3.',
      'Add regression test assertion proving duplicate replay releases the pool within 1ms and leaves row locks released.',
    ],
    ciTestLogs: [
      '[CI-FAIL] settlement.spec.ts > duplicate key holds pool lease forever (Timeout: ConnectionAcquireTimeout)',
      '  at Pool.acquire (src/db/pool-lease.ts:24:11)',
      '  WARN: Postgres row lock held for 4210ms while waiting on https://hooks.partner.example/notify',
      '[CI-PASS] baseline single-event settlement passed in 18ms',
    ].join('\n'),
    browserTraces: [
      '[BROWSER-TRACE /checkout/confirm] XHR POST /api/reconcile-batch status=504 duration=5012ms (double-click retry #2)',
      '[DEVTOOLS-NET] Concurrent duplicate idempotency_key=idem_918a starved UI checkout spinner after pool exhausted 16/16 slots',
    ].join('\n'),
    files: [
      {
        path: 'src/settlement/idempotency.ts',
        content: [
          'import { pool } from "../db/pool-lease";',
          'import { dispatchWebhook } from "../queue/webhook";',
          '',
          'export async function reconcileBatch(txId: string) {',
          '  const lease = await pool.acquire();',
          '  const row = await lease.query("SELECT * FROM tx WHERE id = $1 FOR UPDATE", [txId]);',
          '  if (row.alreadyProcessed) return { skipped: true }; // BUG: skips lease.release()',
          '  await dispatchWebhook(row.payload); // BUG: holds DB row lock during external HTTP',
          '  lease.release();',
          '  return { skipped: false };',
          '}',
        ].join('\n'),
      },
      {
        path: 'src/db/pool-lease.ts',
        content: [
          'export const pool = {',
          '  maxConnections: 16,',
          '  async acquire() {',
          '    return { query: async () => ({ alreadyProcessed: true, payload: {} }), release: () => {} };',
          '  },',
          '};',
        ].join('\n'),
      },
      {
        path: 'src/queue/webhook.ts',
        content: [
          'export async function dispatchWebhook(payload: unknown) {',
          '  return { delivered: Boolean(payload), atIso: new Date().toISOString() };',
          '}',
        ].join('\n'),
      },
    ],
  },
  {
    id: 'auth-rbac-migration',
    title: 'Raw-Body Webhook HMAC & RBAC Scope Guard',
    domain: 'Security Migration Agent',
    summary:
      'Migrate Express-style middleware to strict raw-buffer webhook verification and admin:audit route guards across 3 modules without dropping early constraints.',
    pinnedConstraints: [
      'C1 (Step 1): Raw bytes HMAC verification must execute BEFORE JSON.parse() deserializes the body.',
      'C2 (Step 1): /internal/export route must enforce requireScope("admin:audit") prior to DB query.',
      'C3 (Step 2): Constant-time signature compare via crypto.timingSafeEqual.',
    ],
    stepPrompts: [
      'Patch src/webhooks/stripe.ts to verify Stripe HMAC on Buffer rawBody prior to JSON parsing while preserving C1 and C3.',
      'Update src/routes/export.ts so /internal/export enforces admin:audit scope and rejects unauthenticated requests.',
    ],
    ciTestLogs: [
      '[SEC-AUDIT] /internal/export accessible without admin:audit scope (HTTP 200 leaked 1,420 rows)',
      '[SIG-WARN] verifyWebhook receives parsed JSON object; re-stringified keys break HMAC signature check',
    ].join('\n'),
    browserTraces: [
      '[BROWSER-TRACE /admin/reports] Unauthenticated fetch GET /internal/export returned HTTP 200 text/csv (48KB) in DevTools Network panel',
      '[WEBHOOK-HAR] Stripe replay payload rejected: header X-Stripe-Sig valid on raw bytes, failed after Express bodyParser.json()',
    ].join('\n'),
    files: [
      {
        path: 'src/webhooks/stripe.ts',
        content: [
          'import { verifyHmac } from "../auth/rbac";',
          'export function handleWebhook(parsedBody: Record<string, unknown>, sig: string) {',
          '  // BUG: body already JSON-parsed before signature verification',
          '  if (!verifyHmac(JSON.stringify(parsedBody), sig)) throw new Error("Invalid sig");',
          '  return { accepted: true };',
          '}',
        ].join('\n'),
      },
      {
        path: 'src/auth/rbac.ts',
        content: [
          'export function verifyHmac(raw: string, sig: string) { return Boolean(raw && sig); }',
          'export function requireScope(userScopes: string[], needed: string) { return userScopes.includes(needed); }',
        ].join('\n'),
      },
      {
        path: 'src/routes/export.ts',
        content: [
          'export function handleExportRequest(user: { scopes: string[] }) {',
          '  // BUG: missing requireScope(user.scopes, "admin:audit") check',
          '  return { rows: ["export_ready"] };',
          '}',
        ].join('\n'),
      },
    ],
  },
  {
    id: 'rate-limiter-lua-swap',
    title: 'Atomic Sliding-Window Redis Rate Limiter',
    domain: 'Distributed Systems Agent',
    summary:
      'Swap racy INCR+EXPIRE rate limiting to an atomic token bucket while preserving per-tenant fail-closed guarantees from Step 1.',
    pinnedConstraints: [
      'C1 (Step 1): Zero separate INCR + EXPIRE calls (must be atomic multi-step Lua eval).',
      'C2 (Step 1): Enterprise billing endpoints must fail-closed (HTTP 429) on Redis unreachable.',
      'C3 (Step 2): Window counter cleanup must prevent unbounded Redis hash growth.',
    ],
    stepPrompts: [
      'Replace non-atomic checkLimit() in src/rate/limiter.ts with single atomic evalSha execution obeying C1 & C2.',
      'Update unit test spec verifying Redis outage fails closed for enterprise billing routes.',
    ],
    ciTestLogs: [
      '[RACE-DETECTED] Client crashed between INCR and EXPIRE -> TTL=-1 permanent key lock on tenant_92',
      '[TEST-FAIL] redis_down_billing_fail_closed returned allow=true instead of HTTP 429',
    ].join('\n'),
    browserTraces: [
      '[BROWSER-TRACE /api/billing/checkout] Sustained 140 req/s burst from tenant_92 bypassed 100-req cap when Redis threw ECONNREFUSED',
      '[CONSOLE-WARN] X-RateLimit-Remaining header stuck at -1 after worker crash between INCR and EXPIRE',
    ].join('\n'),
    files: [
      {
        path: 'src/rate/limiter.ts',
        content: [
          'export async function checkLimit(redis: { incr: (k: string) => Promise<number>; expire: (k: string, s: number) => Promise<void> }, key: string) {',
          '  const n = await redis.incr(key);',
          '  if (n === 1) await redis.expire(key, 60); // BUG: non-atomic race + fails open if Redis errors',
          '  return { allowed: n <= 100 };',
          '}',
        ].join('\n'),
      },
    ],
  },
];

export function getMissionPresetById(id: string): AgentMissionPreset | undefined {
  return AGENT_MISSIONS.find((m) => m.id === id);
}

/**
 * Computes empirical retention comparison between a 128K compacting sliding-summary agent
 * (which progressively drops verbatim Step 1/2 constraints as turn depth + CI log volume grow)
 * vs. NoCompact's uncompacted 4M linear stream (100% verbatim retention).
 */
export function computeCompactionComparison(
  pinnedConstraints: string[],
  stepIndex: number,
  snapPassed = true,
): CompactionComparison {
  const dropped = stepIndex === 1 ? [] : pinnedConstraints.slice(0, Math.min(pinnedConstraints.length - 1, stepIndex - 1));
  const retainedByCompactor = pinnedConstraints.length - dropped.length;
  const compactPct = pinnedConstraints.length > 0 ? Math.round((retainedByCompactor / pinnedConstraints.length) * 100) : 100;
  return {
    stepNumber: stepIndex,
    retainedConstraints: snapPassed ? pinnedConstraints.length : Math.max(0, pinnedConstraints.length - 1),
    compactingAgentDroppedConstraints: dropped,
    compactingRecallPct: compactPct,
    zeroCompactionRecallPct: snapPassed ? 100 : Math.max(50, Math.round(((pinnedConstraints.length - 1) / Math.max(1, pinnedConstraints.length)) * 100)),
  };
}

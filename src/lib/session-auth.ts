import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export const SESSION_COOKIE_NAME = 'nc_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24;

const SESSION_ID_RE = /^[A-Za-z0-9_-]{16,64}$/;
const RESPONSE_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;
const MAX_RATE_BUCKETS = 512;

declare global {
  var __nocompactEphemeralSecret: string | undefined;
  var __nocompactRateLimits: Map<string, { count: number; resetAt: number }> | undefined;
}

function getMasterSecret(): string {
  const dedicated = process.env.SESSION_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  const apiKeyFallback = process.env.SUBQ_API_KEY?.trim();
  if (apiKeyFallback && apiKeyFallback.length >= 16) return apiKeyFallback;
  if (!globalThis.__nocompactEphemeralSecret) {
    globalThis.__nocompactEphemeralSecret = randomBytes(32).toString('hex');
  }
  return globalThis.__nocompactEphemeralSecret;
}

function deriveKey(purpose: string): Buffer {
  return Buffer.from(
    hkdfSync(
      'sha256',
      Buffer.from(getMasterSecret(), 'utf8'),
      Buffer.from('nocompact-salt-v1', 'utf8'),
      Buffer.from(purpose, 'utf8'),
      32,
    ),
  );
}

function signPayload(purpose: string, payload: string): string {
  return createHmac('sha256', deriveKey(purpose)).update(payload).digest('base64url');
}

function constantTimeMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSignedSession(): { sessionId: string; cookieValue: string } {
  const sessionId = randomBytes(16).toString('base64url');
  return { sessionId, cookieValue: `${sessionId}.${signPayload('nocompact-session-v1', sessionId)}` };
}

export function verifySignedSessionCookie(rawValue?: string | null): string | null {
  if (!rawValue || typeof rawValue !== 'string') return null;
  const dotIdx = rawValue.indexOf('.');
  if (dotIdx <= 0) return null;
  const sessionId = rawValue.slice(0, dotIdx);
  const sig = rawValue.slice(dotIdx + 1);
  if (!SESSION_ID_RE.test(sessionId) || !sig) return null;
  return constantTimeMatch(sig, signPayload('nocompact-session-v1', sessionId)) ? sessionId : null;
}

export function createOwnershipToken(responseId: string, sessionId: string): string {
  if (!RESPONSE_ID_RE.test(responseId) || !SESSION_ID_RE.test(sessionId)) {
    throw new Error('Invalid responseId or sessionId for NoCompact ownership token');
  }
  return signPayload('nocompact-owner-v1', `${responseId}:${sessionId}`);
}

export function verifyOwnershipToken(
  token: unknown,
  responseId: string,
  callerSessionId: string | null,
): boolean {
  if (typeof token !== 'string' || !callerSessionId || !RESPONSE_ID_RE.test(responseId)) {
    return false;
  }
  if (!SESSION_ID_RE.test(callerSessionId)) return false;
  return constantTimeMatch(token, signPayload('nocompact-owner-v1', `${responseId}:${callerSessionId}`));
}

export function getClientRateKey(req: NextRequest): string {
  const vercelIp = req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const forwarded = req.headers.get('x-forwarded-for')?.split(',').pop()?.trim();
  return vercelIp || realIp || forwarded || 'local';
}

export function checkRateLimit(key: string, maxPerWindow: number, windowMs = 60_000): boolean {
  if (!globalThis.__nocompactRateLimits) globalThis.__nocompactRateLimits = new Map();
  const store = globalThis.__nocompactRateLimits;
  const now = Date.now();
  if (store.size > MAX_RATE_BUCKETS) {
    for (const [k, v] of store) {
      if (v.resetAt <= now) store.delete(k);
    }
    while (store.size > MAX_RATE_BUCKETS) {
      const oldest = store.keys().next().value;
      if (oldest === undefined) break;
      store.delete(oldest);
    }
  }
  const ex = store.get(key);
  if (!ex || ex.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (ex.count >= maxPerWindow) return false;
  ex.count += 1;
  return true;
}

import type { DomainResult, SavantAgentStep, UsageTelemetry } from '@/types/nocompact';

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isString(v: unknown): v is string {
  return typeof v === 'string';
}

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function clampUnit(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
}

export function parseAgentStepJson(raw: string): DomainResult<SavantAgentStep> {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const cleaned = fenced?.[1]?.trim() ?? trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        parsed = JSON.parse(cleaned.slice(start, end + 1));
      } catch (e) {
        return { ok: false, code: 'PARSE_ERROR', error: `Invalid agent JSON: ${(e as Error).message}` };
      }
    } else {
      return { ok: false, code: 'PARSE_ERROR', error: 'Agent response contained no JSON object.' };
    }
  }

  if (
    !isRecord(parsed) ||
    !isString(parsed.targetFile) ||
    !parsed.targetFile.trim() ||
    !isString(parsed.proposedUnifiedDiff) ||
    !parsed.proposedUnifiedDiff.trim()
  ) {
    return { ok: false, code: 'PARSE_ERROR', error: 'Agent step JSON missing non-empty targetFile or proposedUnifiedDiff.' };
  }

  return {
    ok: true,
    data: {
      reasoningSummary: isString(parsed.reasoningSummary) ? parsed.reasoningSummary : 'Full uncompacted execution step.',
      targetFile: parsed.targetFile,
      proposedUnifiedDiff: parsed.proposedUnifiedDiff,
      constraintsReferencedFromStep1: Array.isArray(parsed.constraintsReferencedFromStep1)
        ? parsed.constraintsReferencedFromStep1.filter(isString)
        : [],
      linearTokenNote: isString(parsed.linearTokenNote)
        ? parsed.linearTokenNote
        : 'Full verbatim history retained via previous_response_id without compaction.',
    },
  };
}

export function extractSubqResponseParts(payload: unknown): {
  id: string;
  outputText: string;
  usage: UsageTelemetry;
} | null {
  if (!isRecord(payload) || !isString(payload.id)) return null;

  let outputText = '';
  if (isString(payload.output_text)) {
    outputText = payload.output_text;
  } else if (Array.isArray(payload.output)) {
    const out: string[] = [];
    for (const item of payload.output) {
      if (!isRecord(item) || item.type !== 'message' || !Array.isArray(item.content)) continue;
      for (const part of item.content) {
        if (isRecord(part) && isString(part.text)) out.push(part.text);
      }
    }
    outputText = out.join('\n').trim();
  }
  if (!outputText) return null;

  const u = isRecord(payload.usage) ? payload.usage : {};
  const inputTokens = isNumber(u.input_tokens) ? u.input_tokens : 0;
  const outputTokens = isNumber(u.output_tokens) ? u.output_tokens : 0;
  const reasoningTokens = isRecord(u.output_tokens_details) && isNumber(u.output_tokens_details.reasoning_tokens)
    ? u.output_tokens_details.reasoning_tokens
    : 0;
  const cachedTokens = isRecord(u.input_tokens_details) && isNumber(u.input_tokens_details.cached_tokens)
    ? u.input_tokens_details.cached_tokens
    : 0;
  const totalTokens = isNumber(u.total_tokens) ? u.total_tokens : inputTokens + outputTokens;

  const uncached = Math.max(0, inputTokens - cachedTokens);
  const actualCost = (uncached * 0.1 + cachedTokens * 0.01 + outputTokens * 0.5) / 1_000_000;
  const uncachedFullCost = (inputTokens * 0.1 + outputTokens * 0.5) / 1_000_000;
  const savings = uncachedFullCost > 0 && cachedTokens > 0
    ? Math.round(((uncachedFullCost - actualCost) / uncachedFullCost) * 100)
    : 0;

  return {
    id: payload.id,
    outputText,
    usage: {
      inputTokens,
      cachedTokens,
      outputTokens,
      reasoningTokens,
      totalTokens,
      latencyMs: 0,
      estimatedCostUsd: Number(actualCost.toFixed(6)),
      savingsVsUnCachedPct: savings,
    },
  };
}

export function tryExtractSnapProbability(payload: unknown, key: string): number | null {
  if (!isRecord(payload) || !isRecord(payload.answers)) return null;
  const entry = payload.answers[key];
  if (!isRecord(entry)) return null;
  if (isNumber(entry.noul)) return clampUnit(entry.noul);
  if (isNumber(entry.prob_yes)) return clampUnit(entry.prob_yes);
  if (isNumber(entry.probability)) return clampUnit(entry.probability);
  if (typeof entry.answer === 'boolean') return entry.answer ? 0.9 : 0.1;
  return null;
}

import { describe, expect, it } from 'vitest';
import {
  appendUncompactedTurn,
  createLedgerState,
  HARNESS_BUDGET_CAP,
  SAVANT_WINDOW_LIMIT,
  sealLedger,
} from '@/lib/ledger-state.mjs';
import { AGENT_MISSIONS, computeCompactionComparison } from '@/lib/missions';
import {
  createOwnershipToken,
  createSignedSession,
  verifyOwnershipToken,
  verifySignedSessionCookie,
} from '@/lib/session-auth';
import {
  extractSubqResponseParts,
  parseAgentStepJson,
  tryExtractSnapProbability,
} from '@/lib/subq-parsers';

describe('NoCompact zero-compaction ledger invariants', () => {
  it('maintains compactedTurns === 0 across every appended turn', () => {
    expect(SAVANT_WINDOW_LIMIT).toBe(4_000_000);
    expect(HARNESS_BUDGET_CAP).toBe(3_900_000);

    let ledger = createLedgerState(HARNESS_BUDGET_CAP);
    ledger = appendUncompactedTurn(ledger, 50_000);
    ledger = appendUncompactedTurn(ledger, 25_000);
    expect(ledger.compactedTurns).toBe(0);
    expect(ledger.preservedTurns).toBe(2);
    expect(ledger.usedTokens).toBe(75_000);

    const sealed = sealLedger(ledger);
    expect(sealed.status).toBe('sealed');
    expect(() => appendUncompactedTurn(sealed, 100)).toThrow();
    expect(() => sealLedger(sealed)).toThrow();
  });

  it('rejects overflow and non-positive turns cleanly', () => {
    expect(() => createLedgerState(0)).toThrow();
    expect(() => createLedgerState(SAVANT_WINDOW_LIMIT + 1)).toThrow();
    const s = createLedgerState(1000);
    expect(() => appendUncompactedTurn(s, 0)).toThrow();
    expect(() => appendUncompactedTurn(s, 1001)).toThrow();
  });
});

describe('Compaction failure simulator & mission invariants', () => {
  it('shows 128K compactor drops constraints while NoCompact retains 100%', () => {
    const mission = AGENT_MISSIONS[0]!;
    const step1 = computeCompactionComparison(mission.pinnedConstraints, 1);
    const step3 = computeCompactionComparison(mission.pinnedConstraints, 3);
    expect(step1.zeroCompactionRecallPct).toBe(100);
    expect(step3.zeroCompactionRecallPct).toBe(100);
    expect(step3.compactingRecallPct).toBeLessThan(100);
    expect(step3.compactingAgentDroppedConstraints.length).toBeGreaterThan(0);
  });
});

describe('NoCompact JSON/Snap parsers & HKDF session isolation', () => {
  it('parses fenced agent diff JSON and SubQ token savings cleanly', () => {
    const step = parseAgentStepJson(
      '```json\n{"reasoningSummary":"Move HTTP call out of row lock","targetFile":"src/settlement/idempotency.ts","proposedUnifiedDiff":"@@ -1,4 +1,4 @@\\n-bad\\n+good","constraintsReferencedFromStep1":["C1","C2"],"linearTokenNote":"cached"}\n```',
    );
    expect(step.ok).toBe(true);
    if (step.ok) {
      expect(step.data.targetFile).toBe('src/settlement/idempotency.ts');
    }

    const parts = extractSubqResponseParts({
      id: 'resp_nc_987654',
      output_text: '{"ok":true}',
      usage: { input_tokens: 80000, output_tokens: 900, input_tokens_details: { cached_tokens: 72000 } },
    });
    expect(parts?.usage.cachedTokens).toBe(72000);
    expect(parts?.usage.savingsVsUnCachedPct).toBeGreaterThan(40);
    expect(
      tryExtractSnapProbability({ answers: { preserves_all_pinned_invariants: { prob_yes: 0.94 } } }, 'preserves_all_pinned_invariants'),
    ).toBe(0.94);
  });

  it('rejects forged HKDF ownership tokens across sessions', () => {
    const s1 = createSignedSession();
    const s2 = createSignedSession();
    expect(verifySignedSessionCookie(s1.cookieValue)).toBe(s1.sessionId);
    const tok = createOwnershipToken('resp_nc_abc12345', s1.sessionId);
    expect(verifyOwnershipToken(tok, 'resp_nc_abc12345', s1.sessionId)).toBe(true);
    expect(verifyOwnershipToken(tok, 'resp_nc_abc12345', s2.sessionId)).toBe(false);
  });
});

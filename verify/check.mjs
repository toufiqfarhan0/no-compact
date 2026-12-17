import { appendUncompactedTurn, createLedgerState, sealLedger } from '../src/lib/ledger-state.mjs';

for (const invalidMax of [-1, 0, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '3', 4_000_001]) {
  let threw = false;
  try {
    createLedgerState(invalidMax);
  } catch {
    threw = true;
  }
  if (!threw) {
    throw new Error(`createLedgerState should reject invalid maxTokens: ${String(invalidMax)}`);
  }
}

for (const validMax of [1, 3_900_000, 4_000_000]) {
  const s = createLedgerState(validMax);
  if (s.maxTokens !== validMax || s.usedTokens !== 0 || s.compactedTurns !== 0 || s.preservedTurns !== 0 || s.status !== 'open') {
    throw new Error(`Malformed createLedgerState(${validMax}): ${JSON.stringify(s)}`);
  }
}

function keyOf(s) {
  return `${s.status}:${s.usedTokens}:${s.preservedTurns}:${s.compactedTurns}`;
}

function assertInvariant(s) {
  if (s.compactedTurns !== 0) {
    throw new Error(`Invariant zero-compaction violated: ${JSON.stringify(s)}`);
  }
  if (s.usedTokens < 0 || s.usedTokens > s.maxTokens) {
    throw new Error(`Invariant never-overflows violated: ${JSON.stringify(s)}`);
  }
  if (s.status === 'full' && s.usedTokens !== s.maxTokens) {
    throw new Error(`Invariant full-status-exact violated: ${JSON.stringify(s)}`);
  }
  if (s.preservedTurns < 0 || s.preservedTurns > s.usedTokens) {
    throw new Error(`Invariant preserved-within-tokens violated: ${JSON.stringify(s)}`);
  }
}

const init = createLedgerState(3);
const queue = [init];
const seen = new Map([[keyOf(init), init]]);
let transitions = 0;

while (queue.length > 0) {
  const cur = queue.shift();
  assertInvariant(cur);

  for (const turnTokens of [-1, 0, 0.5, 1, 2, 3, 4]) {
    const allowed = cur.status === 'open' && Number.isInteger(turnTokens) && turnTokens >= 1 && cur.usedTokens + turnTokens <= cur.maxTokens;
    let next = null;
    let threw = false;
    try {
      next = appendUncompactedTurn(cur, turnTokens);
    } catch {
      threw = true;
    }
    if (allowed && threw) throw new Error(`appendUncompactedTurn refused legal transition: ${JSON.stringify(cur)} + ${turnTokens}`);
    if (!allowed && !threw) throw new Error(`appendUncompactedTurn permitted illegal transition: ${JSON.stringify(cur)} + ${turnTokens}`);
    if (allowed && next) {
      transitions += 1;
      assertInvariant(next);
      const k = keyOf(next);
      if (!seen.has(k)) {
        seen.set(k, next);
        queue.push(next);
      }
    }
  }

  const canSeal = cur.status !== 'sealed';
  let sealed = null;
  let threwSeal = false;
  try {
    sealed = sealLedger(cur);
  } catch {
    threwSeal = true;
  }
  if (canSeal && threwSeal) throw new Error(`sealLedger refused legal seal: ${JSON.stringify(cur)}`);
  if (!canSeal && !threwSeal) throw new Error(`sealLedger permitted illegal double-seal: ${JSON.stringify(cur)}`);
  if (canSeal && sealed) {
    transitions += 1;
    assertInvariant(sealed);
    const k = keyOf(sealed);
    if (!seen.has(k)) {
      seen.set(k, sealed);
      queue.push(sealed);
    }
  }
}

console.log(`[exhaustive] verified ${seen.size} reachable states and ${transitions} transitions across NoCompact zero-compaction ledger invariants (0 violations)`);

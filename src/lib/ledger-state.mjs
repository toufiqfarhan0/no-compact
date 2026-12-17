export const SAVANT_WINDOW_LIMIT = 4_000_000;
export const HARNESS_BUDGET_CAP = 3_900_000;

export function createLedgerState(maxTokens) {
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > SAVANT_WINDOW_LIMIT) {
    throw new Error(`Invalid maxTokens: ${String(maxTokens)}`);
  }
  return {
    maxTokens,
    usedTokens: 0,
    compactedTurns: 0,
    preservedTurns: 0,
    status: 'open',
  };
}

export function appendUncompactedTurn(state, turnTokens) {
  if (state.status !== 'open') {
    throw new Error('Cannot append turn into finalized harness ledger');
  }
  if (!Number.isInteger(turnTokens) || turnTokens < 1) {
    throw new Error('turnTokens must be a positive integer');
  }
  if (state.usedTokens + turnTokens > state.maxTokens) {
    throw new Error('Turn exceeds zero-compaction window budget');
  }
  const usedTokens = state.usedTokens + turnTokens;
  return {
    ...state,
    usedTokens,
    compactedTurns: 0, // Zero-compaction invariant: compactedTurns never increments
    preservedTurns: state.preservedTurns + 1,
    status: usedTokens === state.maxTokens ? 'full' : 'open',
  };
}

export function sealLedger(state) {
  if (state.status === 'sealed') {
    throw new Error('Ledger already sealed');
  }
  return {
    ...state,
    status: 'sealed',
  };
}

export interface LedgerState {
  maxTokens: number;
  usedTokens: number;
  compactedTurns: number;
  preservedTurns: number;
  status: 'open' | 'full' | 'sealed';
}

export const SAVANT_WINDOW_LIMIT: number;
export const HARNESS_BUDGET_CAP: number;
export function createLedgerState(maxTokens: number): LedgerState;
export function appendUncompactedTurn(state: LedgerState, turnTokens: number): LedgerState;
export function sealLedger(state: LedgerState): LedgerState;

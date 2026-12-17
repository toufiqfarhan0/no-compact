import { AGENT_MISSIONS, computeCompactionComparison } from './missions';
import { createLedgerState, appendUncompactedTurn, HARNESS_BUDGET_CAP } from '@/lib/ledger-state.mjs';
import type { AgentMissionPreset, CompactionComparison } from '@/types/nocompact';

export interface LiveMissionSpec {
  preset: AgentMissionPreset;
  initialTokens: number;
  maxTokens: number;
  step3Comparison: CompactionComparison;
}

export function buildLiveMissionSpecs(): LiveMissionSpec[] {
  return AGENT_MISSIONS.map((preset) => {
    const totalChars =
      preset.files.reduce((a, f) => a + f.content.length, 0) +
      preset.ciTestLogs.length +
      preset.browserTraces.length +
      preset.pinnedConstraints.join('\n').length;
    const estTokens = Math.max(120, Math.ceil(totalChars / 3.4));
    let ledger = createLedgerState(HARNESS_BUDGET_CAP);
    ledger = appendUncompactedTurn(ledger, estTokens);
    return {
      preset,
      initialTokens: ledger.usedTokens,
      maxTokens: ledger.maxTokens,
      step3Comparison: computeCompactionComparison(preset.pinnedConstraints, 3),
    };
  });
}

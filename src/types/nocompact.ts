export interface MissionFile {
  path: string;
  content: string;
}

export interface AgentMissionPreset {
  id: string;
  title: string;
  domain: string;
  summary: string;
  files: MissionFile[];
  ciTestLogs: string;
  browserTraces: string;
  pinnedConstraints: string[];
  stepPrompts: string[];
}

export interface SnapGateVerdict {
  passed: boolean;
  probabilityPreservesInvariants: number;
  rationale: string;
  checkedConstraints: string[];
}

export interface SavantAgentStep {
  reasoningSummary: string;
  targetFile: string;
  proposedUnifiedDiff: string;
  constraintsReferencedFromStep1: string[];
  linearTokenNote: string;
}

export interface UsageTelemetry {
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  latencyMs: number;
  estimatedCostUsd: number;
  savingsVsUnCachedPct: number;
}

export interface CompactionComparison {
  stepNumber: number;
  retainedConstraints: number;
  compactingAgentDroppedConstraints: string[];
  compactingRecallPct: number;
  zeroCompactionRecallPct: number;
}

export interface HarnessTurnResult {
  stepIndex: number;
  prompt: string;
  responseId: string;
  agentStep: SavantAgentStep;
  snapGate: SnapGateVerdict;
  compactionComparison: CompactionComparison;
  usage: UsageTelemetry;
}

export interface LiveHarnessInitResult {
  runId: string;
  mode: 'live-subq';
  missionTitle: string;
  responseId: string;
  ownershipToken: string;
  ledgerState: {
    maxTokens: number;
    usedTokens: number;
    compactedTurns: number;
    preservedTurns: number;
    status: 'open' | 'full' | 'sealed';
  };
  firstTurn: HarnessTurnResult;
}

export type DomainResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: 'VALIDATION_ERROR' | 'API_ERROR' | 'PARSE_ERROR' | 'BUDGET_OVERFLOW'; error: string };

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck, ShieldWarning, Play, ArrowRight } from '@phosphor-icons/react';
import { fetchNdjsonOrJson } from '@/lib/fetch-ndjson';
import type { LiveMissionSpec } from '@/lib/preset-view-data';
import type { HarnessTurnResult, LiveHarnessInitResult } from '@/types/nocompact';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface WorkbenchClientProps {
  specs: LiveMissionSpec[];
  subqOnline: boolean;
  initialMissionId?: string;
}

export function WorkbenchClient({ specs, subqOnline, initialMissionId }: WorkbenchClientProps) {
  const defaultMission =
    specs.find((s) => s.preset.id === initialMissionId)?.preset ?? specs[0]!.preset;

  const [selectedId, setSelectedId] = useState<string>(defaultMission.id);
  const [stepPrompt, setStepPrompt] = useState<string>(defaultMission.stepPrompts[0] ?? '');
  const [extraContext, setExtraContext] = useState<string>('');
  const [effort, setEffort] = useState<'low' | 'medium' | 'high'>('low');
  const [running, setRunning] = useState<boolean>(false);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [session, setSession] = useState<LiveHarnessInitResult | null>(null);
  const [turns, setTurns] = useState<HarnessTurnResult[]>([]);
  const [currentOwnershipToken, setCurrentOwnershipToken] = useState<string>('');
  const [currentResponseId, setCurrentResponseId] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const activeMission = specs.find((s) => s.preset.id === selectedId)?.preset ?? defaultMission;

  useEffect(() => {
    setSession(null);
    setTurns([]);
    setCurrentOwnershipToken('');
    setCurrentResponseId('');
    setStepPrompt(activeMission.stepPrompts[0] ?? '');
    setExtraContext('');
    setErrorMsg(null);
    return () => {
      abortRef.current?.abort();
    };
    // Reset cleanly only when mission ID changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMission.id]);

  const handleStartHarness = async () => {
    if (running) return;
    abortRef.current?.abort();
    setRunning(true);
    setLiveStatus('Starting live SubQ Savant Step 1...');
    setErrorMsg(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { ok, status, data: json } = await fetchNdjsonOrJson<LiveHarnessInitResult & { error?: string }>(
        '/api/harness/start',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          onStatus: setLiveStatus,
          body: JSON.stringify({
            missionId: selectedId,
            prompt: stepPrompt,
            extraContext: extraContext.trim() || undefined,
            reasoningEffort: effort,
          }),
        },
      );
      if (!ok) throw new Error(json.error || `Start failed (${status})`);
      if (abortRef.current !== controller) return;
      setSession(json);
      setTurns([json.firstTurn]);
      setCurrentOwnershipToken(json.ownershipToken);
      setCurrentResponseId(json.responseId);
      setStepPrompt(activeMission.stepPrompts[1] ?? 'Verify earlier constraints and write a focused unit test.');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setErrorMsg(e instanceof Error ? e.message : 'Failed to start live harness run.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setRunning(false);
        setLiveStatus(null);
      }
    }
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running || !session || !currentResponseId || !stepPrompt.trim()) return;
    abortRef.current?.abort();
    setRunning(true);
    setLiveStatus(`Starting live SubQ Step ${turns.length + 1}...`);
    setErrorMsg(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const nextIdx = turns.length + 1;
    try {
      const { ok, status, data: json } = await fetchNdjsonOrJson<{
        ok?: boolean;
        ownershipToken?: string;
        ledgerState?: LiveHarnessInitResult['ledgerState'];
        turn?: HarnessTurnResult;
        error?: string;
      }>('/api/harness/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        onStatus: setLiveStatus,
        body: JSON.stringify({
          missionId: selectedId,
          previousResponseId: currentResponseId,
          ownershipToken: currentOwnershipToken,
          usedTokensSoFar: session.ledgerState.usedTokens,
          stepIndex: nextIdx,
          prompt: stepPrompt.trim(),
          reasoningEffort: effort,
        }),
      });
      if (!ok || !json.turn) throw new Error(json.error || `Step ${nextIdx} failed (${status})`);
      if (abortRef.current !== controller) return;
      setTurns((prev) => [...prev, json.turn!]);
      if (json.ledgerState) {
        setSession((prev) => (prev ? { ...prev, ledgerState: json.ledgerState! } : prev));
      }
      setCurrentResponseId(json.turn.responseId);
      setCurrentOwnershipToken(json.ownershipToken || currentOwnershipToken);
      const upcoming = activeMission.stepPrompts[nextIdx] ?? '';
      setStepPrompt(upcoming);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorMsg(err instanceof Error ? err.message : 'Harness step execution failed.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setRunning(false);
        setLiveStatus(null);
      }
    }
  };

  const exportLog = useCallback(() => {
    if (!session) return;
    const md = [
      `# NoCompact Uncompacted Agent Run — ${session.missionTitle}`,
      `Run ID: ${session.runId} | Compacted Turns: 0 | Preserved Turns: ${turns.length}`,
      '',
      '## Pinned Invariants',
      ...activeMission.pinnedConstraints.map((c) => `- ${c}`),
      '',
      ...turns.flatMap((t) => [
        `## Step ${t.stepIndex} (Response: ${t.responseId})`,
        `- Target File: ${t.agentStep.targetFile}`,
        `- Snap Safety Gate: ${t.snapGate.passed ? 'PASSED' : 'FLAGGED'} (${Math.round(t.snapGate.probabilityPreservesInvariants * 100)}%)`,
        `- Compacting 128K Recall: ${t.compactionComparison.compactingRecallPct}% vs. NoCompact: 100%`,
        `- Cached Tokens: ${t.usage.cachedTokens.toLocaleString()} (${t.usage.savingsVsUnCachedPct}% cost saved)`,
        '',
        '```diff',
        t.agentStep.proposedUnifiedDiff,
        '```',
        '',
      ]),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nocompact-run-${session.runId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeMission.pinnedConstraints, session, turns]);

  const latestTurn = turns[turns.length - 1] ?? null;

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#nc-main" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        activeRoute="workbench"
        showWorkbenchControls
        subqOnline={subqOnline}
        hasSession={Boolean(session)}
        onExportSession={exportLog}
      />

      <main id="nc-main" className="mx-auto max-w-[1440px] px-5 py-10 md:px-16 md:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[410px_1fr]">
          {/* Left Chassis: Mission & Pinned Constraints */}
          <section className="ribbon-chassis h-fit p-6">
            <h1 className="text-[24px] text-[var(--color-ink)]">Zero-compaction IDE</h1>
            <p className="mt-1.5 text-[14px] text-[var(--color-muted)]">
              Verbatim codebase + CI logs + constraints chained over SubQ previous_response_id.
            </p>

            <div className="mt-5 space-y-2.5">
              <p className="m-0 block text-[13px] text-[var(--color-muted)]">Select agent mission</p>
              {specs.map((s) => {
                const chosen = s.preset.id === selectedId;
                return (
                  <button
                    key={s.preset.id}
                    type="button"
                    disabled={running}
                    onClick={() => setSelectedId(s.preset.id)}
                    className={`w-full rounded-[12px] border p-3.5 text-left transition-colors disabled:opacity-60 ${
                      chosen
                        ? 'border-[var(--color-accent)] bg-[#0c1422]'
                        : 'border-[var(--color-rule)] bg-[#070b14] hover:border-[#343c48]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-medium text-[var(--color-ink)]">{s.preset.title}</span>
                      <span className="num shrink-0 whitespace-nowrap text-[12px] text-[var(--color-accent)]">
                        {s.preset.pinnedConstraints.length} locks
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--color-muted)]">{s.preset.domain}</p>
                  </button>
                );
              })}
            </div>

            <div className="ribbon-bed mt-5 p-4">
              <p className="m-0 text-[12px] font-medium text-[var(--color-accent)]">
                Pinned Step-1/Step-2 invariants (never compacted)
              </p>
              <ul className="mt-2.5 space-y-2 text-[12px] leading-[1.45] text-[var(--color-ink-2)]">
                {activeMission.pinnedConstraints.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <label htmlFor="nc-effort" className="text-[13px] text-[var(--color-muted)]">
                Reasoning depth
              </label>
              <select
                id="nc-effort"
                value={effort}
                onChange={(e) => setEffort(e.target.value as 'low' | 'medium' | 'high')}
                className="min-h-[38px] rounded-[8px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-[13px] text-[var(--color-ink)]"
              >
                <option value="low">Low (fast)</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-[10px] border border-[#edb980]/40 bg-[#edb980]/10 px-3.5 py-2.5 text-[13px] text-[var(--color-accent)]"
              >
                {errorMsg}
              </div>
            )}

            {!session && (
              <div className="mt-5 space-y-3">
                <label htmlFor="step1-prompt" className="block text-[13px] text-[var(--color-muted)]">
                  Step 1 prompt
                </label>
                <textarea
                  id="step1-prompt"
                  rows={3}
                  value={stepPrompt}
                  onChange={(e) => setStepPrompt(e.target.value)}
                  className="w-full rounded-[10px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3 text-[13px] text-[var(--color-ink)]"
                />
                <label htmlFor="extra-context-input" className="block text-[12px] text-[var(--color-muted)]">
                  Attach extra repo file or browser trace (optional)
                </label>
                <textarea
                  id="extra-context-input"
                  rows={2}
                  value={extraContext}
                  onChange={(e) => setExtraContext(e.target.value)}
                  placeholder="Paste extra code module, failing test trace, or DOM log to pin verbatim in Step 1..."
                  className="w-full rounded-[10px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-2.5 font-mono text-[12px] text-[var(--color-ink)]"
                />
                <button
                  type="button"
                  onClick={handleStartHarness}
                  disabled={running}
                  className="ribbon-btn ribbon-btn-primary w-full"
                >
                  <Play size={14} weight="fill" className="mr-2" aria-hidden="true" />
                  <span>{running ? (liveStatus || 'Running Step 1 + Snap gate...') : 'Launch uncompacted mission'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Right Split IDE Stage: Live Turns + Telemetry + Compaction Simulator */}
          <section className="space-y-6">
            {!session ? (
              <div className="ribbon-chassis p-8">
                <span className="text-[13px] text-[var(--color-accent)]">Mission ready · Strict live API</span>
                <h2 className="mt-2 text-[32px] text-[var(--color-ink)]">{activeMission.title}</h2>
                <p className="mt-2.5 text-[15px] text-[var(--color-ink-2)]">{activeMission.summary}</p>

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="ribbon-bed p-4">
                    <p className="m-0 text-[12px] text-[var(--color-muted)]">Initial files loaded whole</p>
                    <ul className="mt-2 space-y-1.5 font-mono text-[12px] text-[var(--color-ink)]">
                      {activeMission.files.map((f) => (
                        <li key={f.path}>• {f.path}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="ribbon-bed p-4">
                    <p className="m-0 text-[12px] text-[var(--color-muted)]">Captured CI failure logs</p>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-[1.45] text-[var(--color-accent)]">
                      {activeMission.ciTestLogs}
                    </pre>
                  </div>
                  <div className="ribbon-bed p-4">
                    <p className="m-0 text-[12px] text-[var(--color-muted)]">Captured browser &amp; HAR traces</p>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-[1.45] text-[var(--color-ink-2)]">
                      {activeMission.browserTraces}
                    </pre>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Top Live Telemetry Strip */}
                <div className="ribbon-chassis p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-rule)] pb-4">
                    <div>
                      <span className="text-[13px] text-[var(--color-muted)]">
                        {session.runId} · Compacted turns: {session.ledgerState.compactedTurns}
                      </span>
                      <h2 className="mt-1 text-[26px] text-[var(--color-ink)]">{session.missionTitle}</h2>
                    </div>

                    <div className="flex flex-wrap gap-3 text-[13px]">
                      <span className="num rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 py-1.5 text-[var(--color-ink)]">
                        Preserved turns: {turns.length} / 50+ horizon
                      </span>
                      {latestTurn && (
                        <>
                          <span className="num rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 py-1.5 text-[var(--color-accent)]">
                            Cached tokens: {latestTurn.usage.cachedTokens.toLocaleString()} ({latestTurn.usage.savingsVsUnCachedPct}% saved)
                          </span>
                          <span className="num rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 py-1.5 text-[var(--color-ink-2)]">
                            128K Compactor recall: {latestTurn.compactionComparison.compactingRecallPct}% vs 100%
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Step execution continuation form */}
                  <form onSubmit={handleNextStep} className="mt-5 flex flex-wrap gap-3">
                    <label htmlFor="next-step-input" className="sr-only">
                      Next uncompacted agent step prompt
                    </label>
                    <input
                      id="next-step-input"
                      value={stepPrompt}
                      onChange={(e) => setStepPrompt(e.target.value)}
                      placeholder="Issue next refactoring or verification step over the live uncompacted Savant session..."
                      className="min-h-[46px] flex-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 text-[14px] text-[var(--color-ink)]"
                    />
                    <button
                      type="submit"
                      disabled={running || !stepPrompt.trim()}
                      className="ribbon-btn ribbon-btn-primary px-6 text-[14px]"
                    >
                      <span>{running ? (liveStatus || `Running Step ${turns.length + 1}...`) : `Run Step ${turns.length + 1}`}</span>
                      <ArrowRight size={14} className="ml-2" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => {
                        abortRef.current?.abort();
                        setSession(null);
                        setTurns([]);
                        setCurrentOwnershipToken('');
                        setCurrentResponseId('');
                        setStepPrompt(activeMission.stepPrompts[0] ?? '');
                        setErrorMsg(null);
                      }}
                      className="ribbon-btn border border-[var(--color-rule)] px-4 text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                    >
                      Reset
                    </button>
                  </form>
                </div>

                {/* Live Context Heartbeat & Cached-Token Cost Meter */}
                {latestTurn && (
                  <div className="ribbon-chassis p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-rule)] pb-4">
                      <div>
                        <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--color-accent)]">
                          <span className="h-2 w-2 rounded-full bg-[#34d399]" aria-hidden="true" />
                          Live Context Heartbeat &amp; Cached-Token Cost Meter
                        </span>
                        <h3 className="mt-1 text-[18px] text-[var(--color-ink)]">
                          Linear SSA economics vs. lossy compaction overhead
                        </h3>
                      </div>
                      <span className="num text-[12px] text-[var(--color-muted)]">
                        Window: {session.ledgerState.usedTokens.toLocaleString()} / {session.ledgerState.maxTokens.toLocaleString()} tok
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div className="ribbon-bed p-3.5">
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">Compacted turns</p>
                        <p className="num mt-1 text-[24px] text-[#34d399]">{session.ledgerState.compactedTurns}</p>
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">100% verbatim retained</p>
                      </div>
                      <div className="ribbon-bed p-3.5">
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">Cumulative cost</p>
                        <p className="num mt-1 text-[24px] text-[var(--color-ink)]">
                          ${turns.reduce((acc, t) => acc + t.usage.estimatedCostUsd, 0).toFixed(4)}
                        </p>
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">$0.01/1M cached rate</p>
                      </div>
                      <div className="ribbon-bed p-3.5">
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">KV cached tokens</p>
                        <p className="num mt-1 text-[24px] text-[var(--color-accent)]">
                          {turns.reduce((acc, t) => acc + t.usage.cachedTokens, 0).toLocaleString()}
                        </p>
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">
                          Latest {latestTurn.usage.savingsVsUnCachedPct}% saved vs uncached
                        </p>
                      </div>
                      <div className="ribbon-bed p-3.5">
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">128K compactor recall</p>
                        <p className="num mt-1 text-[24px] text-[#f29b9b]">
                          {latestTurn.compactionComparison.compactingRecallPct}%
                        </p>
                        <p className="m-0 text-[11px] text-[var(--color-muted)]">vs 100% on NoCompact</p>
                      </div>
                    </div>

                    {/* Visual Heartbeat Bar & Turn Retention Polyline */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] text-[var(--color-muted)]">
                        <span>Zero-compaction stream utilization ({Math.max(1, Math.round((session.ledgerState.usedTokens / session.ledgerState.maxTokens) * 1000) / 10)}% of 3.9M cap)</span>
                        <span className="num">{turns.length} live previous_response_id hop(s)</span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-paper-2)]">
                        <div
                          className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(2, (session.ledgerState.usedTokens / session.ledgerState.maxTokens) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Split-Screen Live Turn Comparison & SubQ Snap Mutation Gates */}
                <div className="space-y-4">
                  {turns.map((t) => {
                    const dropped = t.compactionComparison.compactingAgentDroppedConstraints;
                    return (
                      <article key={t.stepIndex} className="ribbon-chassis p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-3.5">
                          <div>
                            <span className="text-[12px] text-[var(--color-accent)]">
                              Step {t.stepIndex} · Split-screen live comparison
                            </span>
                            <h3 className="mt-0.5 text-[19px] text-[var(--color-ink)]">{t.agentStep.targetFile}</h3>
                          </div>

                          <div className="flex items-center gap-2.5 text-[13px]">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
                                t.snapGate.passed
                                  ? 'border-[var(--color-accent)]/40 bg-[#edb980]/10 text-[var(--color-accent)]'
                                  : 'border-[#e85d5d]/40 bg-[#e85d5d]/10 text-[#f29b9b]'
                              }`}
                            >
                              {t.snapGate.passed ? (
                                <ShieldCheck size={15} aria-hidden="true" />
                              ) : (
                                <ShieldWarning size={15} aria-hidden="true" />
                              )}
                              <span>
                                Snap gate: {t.snapGate.passed ? 'PASSED' : 'HALTED'} ({Math.round(t.snapGate.probabilityPreservesInvariants * 100)}%)
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                          {/* Left Split: NoCompact Uncompacted 4M Agent */}
                          <div className="ribbon-bed flex flex-col justify-between p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-medium text-[#34d399]">
                                  NoCompact (4M Uncompacted SSA)
                                </span>
                                <span className="num text-[11px] text-[var(--color-accent)]">
                                  {t.compactionComparison.zeroCompactionRecallPct}% invariant recall
                                </span>
                              </div>
                              <p className="mt-2 text-[13px] text-[var(--color-ink-2)]">
                                {t.agentStep.reasoningSummary}
                              </p>
                              <pre className="mt-3 overflow-x-auto rounded-[8px] border border-[var(--color-rule)] bg-[#060a12] p-3 font-mono text-[11.5px] leading-[1.5] text-[var(--color-ink)]">
                                {t.agentStep.proposedUnifiedDiff}
                              </pre>
                            </div>
                            <p className="num mt-3 text-[11px] text-[var(--color-muted)]">
                              Invariants cited: {t.agentStep.constraintsReferencedFromStep1.join(', ') || 'None explicitly cited'}
                            </p>
                          </div>

                          {/* Right Split: Simulated 128K Compacting Summary Agent */}
                          <div className="rounded-[12px] border border-[#e85d5d]/30 bg-[#140d12] p-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-medium text-[#f29b9b]">
                                Standard 128K Compactor (Baseline)
                              </span>
                              <span className="num text-[11px] text-[#f29b9b]">
                                {t.compactionComparison.compactingRecallPct}% invariant recall
                              </span>
                            </div>
                            {dropped.length === 0 ? (
                              <p className="mt-2 text-[13px] text-[var(--color-ink-2)]">
                                Turn 1 fits inside the initial 128K window before sliding-summary compaction triggers. Watch Turn 2+ as older tool logs and pinned constraints begin evicting.
                              </p>
                            ) : (
                              <div className="mt-2 space-y-2.5 text-[12.5px]">
                                <p className="m-0 text-[#f29b9b]">
                                  Sliding-window summary compressed Step 1 logs into vague prose and evicted {dropped.length} invariant(s):
                                </p>
                                <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--color-ink-2)]">
                                  {dropped.map((c) => (
                                    <li key={c}>{c}</li>
                                  ))}
                                </ul>
                                <p className="m-0 rounded-[8px] border border-[#e85d5d]/25 bg-[#e85d5d]/10 p-2.5 font-mono text-[11px] text-[#fca5a5]">
                                  Resulting blind spot: Agent emits syntactically valid code that violates evicted Step-1 constraints.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

# NoCompact

<p align="center">
  <a href="https://no-compact.vercel.app"><img src="assets/nocompact-landing-hero.png" alt="NoCompact dark engineering Ribbon hero with telemetry mixer, full-context retention monitor, and coral signal control" width="100%"></a>
</p>

<p align="center">
  <a href="https://no-compact.vercel.app"><img src="https://img.shields.io/badge/Live%20App-no--compact.vercel.app-E85D5D?style=for-the-badge&labelColor=090D16" alt="Live Vercel App: https://no-compact.vercel.app"></a>
  <img src="https://img.shields.io/badge/Contextmaxxing-Best%20Agent%20Workflow%20(%245K)%20%2B%20Grand%20Prize%20(%2420K)-EDB980?style=for-the-badge&labelColor=090D16" alt="The Contextmaxxing Competition Track: Best Agent Workflow and Grand Prize">
  <img src="https://img.shields.io/badge/SubQ%20Savant%201.4-Zero--Compaction%204M%20Thread-E85D5D?style=for-the-badge&labelColor=090D16" alt="SubQ Savant 1.4 Zero-Compaction 4M Thread">
  <img src="https://img.shields.io/badge/SubQ%20Snap%201.3-Pre--Mutation%20Safety%20Gate-161D2F?style=for-the-badge&labelColor=4B5563" alt="SubQ Snap 1.3 Pre-Mutation Safety Gate">
  <img src="https://img.shields.io/badge/Execution-Strict%20Live%20SubQ%20API-2E7D32?style=for-the-badge&labelColor=090D16" alt="Strict Live SubQ API Only">
  <a href="#judge-the-gate-in-90-seconds"><img src="https://img.shields.io/badge/100x%20verify-14%20states%20exhaustive-1D4ED8?style=for-the-badge&labelColor=090D16" alt="14 states exhaustive check holds"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-F5F0E8?style=for-the-badge&labelColor=090D16" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://no-compact.vercel.app/workbench"><b>Try Live App</b></a>
  &nbsp;·&nbsp; <a href="#why-compaction-breaks-coding-agents">Why zero compaction</a>
  &nbsp;·&nbsp; <a href="#live-screens-and-split-ide">Live screens</a>
  &nbsp;·&nbsp; <a href="#by-the-numbers">By the numbers</a>
  &nbsp;·&nbsp; <a href="#judge-the-gate-in-90-seconds">Judge in 90s</a>
  &nbsp;·&nbsp; <a href="#primary-track-and-category-fit">Track fit</a>
  &nbsp;·&nbsp; <a href="#how-it-works">How it works</a>
  &nbsp;·&nbsp; <a href="#quick-start">Run it</a>
  &nbsp;·&nbsp; <a href="#http-api-and-routes">API &amp; routes</a>
</p>

<br>

**Live Deployment:** [https://no-compact.vercel.app](https://no-compact.vercel.app) ([/workbench](https://no-compact.vercel.app/workbench) · [/pitch](https://no-compact.vercel.app/pitch) · [/api/health](https://no-compact.vercel.app/api/health))

> **"On Step 1, you pin one rule: never hold a Postgres row lock across an external HTTP call. By Step 3, a 128K coding agent summarizes Step 1 into loose notes and ships the deadlock anyway."**<br>
> Coding agents lose accuracy once conversation turns, CI output, and browser traces cross a `128K–200K` limit and trigger context compaction. Compaction shrinks exact symbol contracts and edge-case logs into vague bullet points so multi-step refactors violate earlier rules.

**Who uses it & what workflow it replaces.** Built for backend/platform engineers and developer-tool builders running multi-step coding agents on real repositories, failing CI suites, and browser traces. Instead of watching an agent fix Step 1 cleanly and then quietly violate a row-lock, raw-buffer webhook check, or Redis script invariant at Step 2 or Step 4 after summary compression, every line stays intact.

NoCompact is a **zero-compaction `4M`-token coding agent harness and live context monitor**. Turn 1 loads your source files, CI test failure logs, DevTools/browser traces, optional custom snippets, and pinned Step-1 rules into `subq-savant-1.4` (`POST /v1/responses`, `store: true`) inside [`ledger-state.mjs`](src/lib/ledger-state.mjs)'s `3,900,000`-token ledger (`compactedTurns === 0`). Follow-up turns continue over `previous_response_id` across a `50+` step horizon with cached prefix reads at `$0.01/1M`, checked before every write by `subq-snap-1.3` (`/v1/systemone`) and displayed in a live **Split-Screen Comparison + Context Heartbeat & Cost Meter**. Built for The Contextmaxxing Competition with zero cached fakes.

## Table of contents

- [What it is](#what-it-is)
- [Primary track and category fit](#primary-track-and-category-fit)
- [Why compaction breaks coding agents](#why-compaction-breaks-coding-agents)
- [Live screens and split IDE](#live-screens-and-split-ide)
- [How anyone can use it](#how-anyone-can-use-it)
- [What it does](#what-it-does)
- [How NoCompact uses SubQ Savant and Snap](#how-nocompact-uses-subq-savant-and-snap)
- [Built with](#built-with)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Verification and live-only guarantees](#verification-and-live-only-guarantees)
  - [By the numbers](#by-the-numbers)
  - [Judge the gate in 90 seconds](#judge-the-gate-in-90-seconds)
  - [How this meets the Contextmaxxing criteria](#how-this-meets-the-contextmaxxing-criteria)
  - [Honesty: limitations](#honesty-limitations)
- [How it works](#how-it-works)
  - [One live multi-turn run, measured](#one-live-multi-turn-run-measured)
  - [Source & invariant map](#source--invariant-map)
- [HTTP API and routes](#http-api-and-routes)
- [Curated benchmark missions](#curated-benchmark-missions)
- [Configuration](#configuration)
- [Deploy to Vercel (Free Hobby Plan)](#deploy-to-vercel-free-hobby-plan)
- [Repository layout](#repository-layout)

## What it is

NoCompact keeps every source file, CI log, browser trace, and safety rule intact across long coding sessions:

- **Zero-compaction ledger (`compactedTurns === 0`):** [`ledger-state.mjs`](src/lib/ledger-state.mjs) enforces immutable step bounds inside `HARNESS_BUDGET_CAP` (`3,900,000` tokens inside Savant's `4,000,000`-token window) where compacted turns stay `0` across all `14` verified states in `verify/check.mjs`.
- **Split-screen proof (`NoCompact` vs `128K Compactor`):** Each live step shows NoCompact's clean diff and `100%` retained Step-1/Step-2 rules next to a simulated `128K` sliding compactor that drops early constraints down to `67% -> 33%`.
- **Context Heartbeat & Cost Meter:** Shows live cumulative tokens (`usedTokens / 3,900,000`), USD spend, cached prefix reuse (`$0.01/1M` cached reads vs `$0.10/1M` uncached), and `50+` step capacity.
- **Pre-write SubQ Snap safety gate:** [`verifyMutationWithSnapGate`](src/lib/subq-client.ts) sends every proposed diff (failing closed above `32,000` chars rather than truncating) to `subq-snap-1.3` (`/v1/systemone`) strictly against Step-1 rules before approving the edit.

## Primary track and category fit

Per The Contextmaxxing Competition rubric:

| Track | Prize | Fit in NoCompact |
| --- | --- | --- |
| **Best Agent Workflow** *(Primary Track)* | `$5,000` (`$2,500` cash + `$2,500` credits) | Stateful `previous_response_id` coding harness holding full repo + CI failure logs + browser/HAR traces verbatim across long-horizon turns (`compactedTurns === 0`), gated before every write by `subq-snap-1.3` + `scripts/nocompact-cli.mjs`. |
| **Grand Prize** *(Overall)* | `$20,000` (`$10,000` cash + `$10,000` credits) | Live split-screen IDE proving why `128K` compaction silently fails at Step 2+, backed by exhaustive 14-state formal verification, `35/40` mutation kills (`87.5%`), HKDF session isolation, HSTS + CSP headers, and AgentShield Grade A (`100/100`). |
| **Best Coding Application** *(Secondary)* | `$5,000` (`$2,500` cash + `$2,500` credits) | Multi-file refactoring workflow producing verified unified diffs against pinned security/concurrency locks, browser network/XHR traces, and Markdown session export. |

## Why compaction breaks coding agents

Across multi-step debugging and refactoring sessions:

1. **Early invariants look "inactive" during later cleanup:** At Step 1 you anchor `Never hold Postgres row lock during external HTTP webhook dispatch` or `Raw bytes HMAC verification must execute BEFORE JSON.parse()`.
2. **Logs & browser traces push 128K windows past compaction thresholds:** Full test suites, stack traces, and HAR/DevTools traces push summarizing agents to compress Step 1 instructions into vague bullet points.
3. **Subtle regressions slip past syntax checks:** The compacted agent writes clean TypeScript at Step 2 or Step 3 while violating the forgotten Step-1 lock or buffer check. NoCompact never compacts (`previous_response_id` + `0.01/1M` cached reads) and validates every proposed diff on SubQ Snap before write.

## Live screens and split IDE

<table>
<tr>
<td width="50%"><img src="assets/nocompact-workbench.png" alt="NoCompact /workbench IDE showing pinned invariants, full source files, CI logs, browser traces, and extra context attachment" width="100%"></td>
<td width="50%"><img src="assets/nocompact-pipeline.png" alt="NoCompact /pipeline showing zero-compaction Savant flow, Snap pre-mutation gate, and compaction comparison" width="100%"></td>
</tr>
<tr>
<td align="center"><sub><code>/workbench</code> — Zero-compaction IDE with repo, CI logs &amp; browser traces</sub></td>
<td align="center"><sub><code>/pipeline</code> — Chained Savant + Snap safety gate telemetry</sub></td>
</tr>
<tr>
<td width="50%"><img src="assets/nocompact-how-it-works.png" alt="NoCompact /how-it-works architecture explanation, ledger-state invariants, and KV economics" width="100%"></td>
<td width="50%"><img src="assets/nocompact-pitch.png" alt="NoCompact /pitch 8-slide Coral presentation deck" width="100%"></td>
</tr>
<tr>
<td align="center"><sub><code>/how-it-works</code> — Ledger invariants &amp; compaction failure anatomy</sub></td>
<td align="center"><sub><code>/pitch</code> — 8-slide Coral interactive pitch deck</sub></td>
</tr>
</table>

<details>
<summary><b>Mobile Chrome captures (390×844 · 0 broken checks including high-DPI canvas)</b></summary>
<br>

| Mobile Landing (`390×844@2x`) | Mobile Workbench (`390×844`) | Mobile Pitch Deck (`390×844`) |
| :---: | :---: | :---: |
| ![NoCompact Landing Mobile](assets/nocompact-mobile-home.png) | ![NoCompact Workbench Mobile](assets/nocompact-mobile-workbench.png) | ![NoCompact Pitch Mobile](assets/nocompact-mobile-pitch.png) |

</details>

## How anyone can use it

NoCompact gives engineers and judges **three live ways to evaluate zero-compaction `subq-savant-1.4` + `subq-snap-1.3` orchestration**:

1. **Split-Screen Workbench (`/workbench`):** Choose `Settlement Idempotency & Pool Lease Refactor`, `Raw-Body Webhook HMAC & RBAC Scope Guard`, or `Atomic Sliding-Window Redis Rate Limiter`, click **Launch uncompacted mission** (Step 1), inspect the diff + `subq-snap-1.3` verdict + Context Heartbeat & Cached-Token Cost Meter, then run **Step 2**, **Step 3**, or custom continuation commands over `previous_response_id` while watching the `128K Compactor` drop Step-1 invariants live on the right split pane.
2. **Inject your own module or DevTools trace (`/workbench` -> `Attach extra repo file or browser trace`):** Paste up to `60 KB` of custom code, failing stack traces, or HAR/console logs alongside the Step 1 prompt so Savant holds them verbatim in its uncompacted KV cache across all follow-up turns.
3. **Standalone Harness CLI (`scripts/nocompact-cli.mjs`):** Execute live multi-step runs from your terminal (`node scripts/nocompact-cli.mjs --mission auth-rbac-migration`) asserting `compactedTurns === 0`, Snap safety pass, and `previous_response_id` cached token reuse.

## What it does

<table>
<tr>
<th width="50%" align="left">Inside the Zero-Compaction IDE (<code>/workbench</code>)</th>
<th width="50%" align="left">In SubQ APIs &amp; Formal Verification</th>
</tr>
<tr valign="top">
<td>

- **Full context bundle on Turn 1:** Displays source files, CI test failures, captured browser/HAR traces, pinned Step-1/Step-2 invariants, and optional `<= 60 KB` custom trace attachment.
- **Live Context Heartbeat & Cached-Token Cost Meter:** Plots `compactedTurns: 0`, cumulative window fill against `3,900,000`, USD spend (`$0.01/1M` cached prefix reads), and cached token savings percentage.
- **Split-Screen Live Comparison:** Shows `NoCompact (4M Uncompacted SSA)` (`100%` recall, unified diff, referenced invariants) beside `Standard 128K Compactor` (`evicted invariants` & blind-spot regression).
- **Continue across steps & export:** Drive `Step 2`, `Step 3`, and arbitrary prompts over `previous_response_id` and export full Markdown session logs (`Export log`).

</td>
<td>

- **De-leaked turn execution + Snap verification:** `POST /api/harness/start` and `POST /api/harness/step` invoke `subq-savant-1.4` (`/v1/responses`) and gate every returned diff with `subq-snap-1.3` (`/v1/systemone`).
- **Fail-closed Snap inspection ceiling:** [`verifyMutationWithSnapGate`](src/lib/subq-client.ts) never silently truncates diffs; diffs exceeding `32,000` chars fail closed (`passed: false`) for manual verification.
- **Zero-compaction ledger state machine:** [`ledger-state.mjs`](src/lib/ledger-state.mjs) enforces immutable non-negative turn bounds, rejects pre-SubQ cap overflows (`HTTP 400`), and locks `compactedTurns === 0`.
- **Stateless session isolation:** HKDF HMAC `nc_session` cookie + `ownershipToken` isolate multi-turn `previous_response_id` continuation (`403` on missing or mismatched cookies).

</td>
</tr>
</table>

## How NoCompact uses SubQ Savant and Snap

- **SubQ Savant (`subq-savant-1.4` via `POST /v1/responses`):** Holds all repository files, CI logs, browser/HAR traces, custom code/trace snippets, and pinned invariants verbatim (`store: true`, streaming `json_object`, `max_output_tokens`: `16,000` on `low` / `24,000` on `medium`/`high`, `290s` timeout). Multi-turn commands pass only the next prompt via `previous_response_id`, reading cached context tokens linearly at `$0.01 / 1M`.
- **SubQ Snap (`subq-snap-1.3` via `POST /v1/systemone`):** Runs independently after each Savant step (`preserves_all_pinned_invariants` `noul` probability check) strictly against the mission's Step-1/Step-2 invariants before accepting the diff.

## Built with

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15">
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vitest-3.2-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/SubQ_API-Savant_1.4_%2B_Snap_1.3-E85D5D?style=flat-square" alt="SubQ Savant 1.4 and Snap 1.3">
</p>

## Prerequisites

- **Node.js 22+** and **npm 10+**
- A live **SubQ API key** from [console.subq.ai](https://console.subq.ai) (`SUBQ_API_KEY`). Without one, `/api/harness/start` and `/api/harness/step` return HTTP `503`. *(No `GITHUB_TOKEN` is required or used.)*

## Quick start

### Option A — Test the live Vercel deployment immediately (no cloning)

- Open **[https://no-compact.vercel.app/workbench](https://no-compact.vercel.app/workbench)**, select any coding mission (optionally paste extra code or browser HAR traces), and click **Launch uncompacted mission** followed by **Run Step 2**.
- Or run the terminal harness CLI directly against the live deployment:

```bash
NOCOMPACT_URL=https://no-compact.vercel.app node scripts/nocompact-cli.mjs --mission ledger-idempotency-refactor
```

### Option B — Run locally from source

```bash
git clone https://github.com/toufiqfarhan0/no-compact.git
cd no-compact
cp .env.example .env.local
# Set SUBQ_API_KEY=sk-proj-... and a random SESSION_SECRET in .env.local (never commit .env.local)

npm install
npm run build
npm run start -- -p 3000
```

For hot-reload development, run `npm run dev` and open `http://127.0.0.1:3000`.

| Open | What you get |
| --- | --- |
| `http://127.0.0.1:3000/` | Ribbon dark hero canvas, interactive telemetry context faders, and live horizon overview |
| `http://127.0.0.1:3000/how-it-works` | Compaction failure mechanics, `previous_response_id` KV economics, and formal invariants |
| `http://127.0.0.1:3000/pipeline` | Two-stage Savant + Snap safety gate architecture and compaction recall breakdown |
| `http://127.0.0.1:3000/pitch` | 8-slide Coral interactive presentation deck |
| `http://127.0.0.1:3000/workbench` | Split-screen Zero-Compaction IDE: curated missions, custom context/trace injection, Context Heartbeat & Cost Meter, Step 1..N execution, Snap gate badges, and Markdown export |
| `http://127.0.0.1:3000/api/health` | JSON health probe confirming `liveOnly: true`, `zeroCompaction: true`, and `subqConfigured` |

## Verification and live-only guarantees

NoCompact enforces formal ledger invariants, static types, security checks, and browser layout tests locally and in CI ([`.github/workflows/checks.yml`](.github/workflows/checks.yml)).

### By the numbers

<table>
<tr>
<td align="center" width="25%"><h2>4M / 3.9M</h2>SubQ Savant window &amp; zero-compaction harness ceiling<br><sub><code>ledger-state.mjs</code> · <code>compactedTurns === 0</code></sub></td>
<td align="center" width="25%"><h2>$0.01 / 1M</h2>Cached KV prefix reuse across chained <code>previous_response_id</code> steps<br><sub>vs. full re-prompt / summarization</sub></td>
<td align="center" width="25%"><h2>14 / 35 of 40</h2>exhaustive ledger states verified &amp; planted mutations killed (<code>87.5%</code>)<br><sub><code>verify/check.mjs</code> · <code>100x verify</code></sub></td>
<td align="center" width="25%"><h2>14 + Live Vercel</h2><code>vitest</code> tests (<code>82.89%</code> cov), <code>tsc</code>, ESLint (<code>0</code> errors), HMAC budget lock &amp; live Vercel E2E<br><sub>desktop (1440px) &amp; mobile (390px)</sub></td>
</tr>
</table>

### Judge the gate in 90 seconds

| Check | What it proves | Command |
| --- | --- | --- |
| **Strict Types & Lint** | Strict TypeScript (`tsc --noEmit`) + `0` ESLint errors (`2` warnings on `postcss.config.mjs` and `LandingPage.tsx`) | `npm run typecheck && npm run lint` |
| **Unit, API & UI Contracts** | `4` Vitest files (`14` tests, `82.89%` statement/line coverage): zero-compaction ledger invariants, signed `usedTokensSoFar`/`stepIndex` claims, SSRF block, SubQ SSE/Snap fail-closed guards, HKDF `403` isolation, React UI | `npm test` |
| **Formal Model Check** | Exhaustive BFS verifying `14` reachable states and `14` transitions (`compactedTurns === 0`, bounded overflow rejection) | `node verify/check.mjs` |
| **Live End-to-End Vercel + CLI** | Against `https://no-compact.vercel.app`: SSR routes, `demoOnly` `400` guard, Step 1 Savant + Snap, `403` isolation, Step 2 cached `previous_response_id` + CLI mission | `NOCOMPACT_URL=https://no-compact.vercel.app node verify/live-e2e.mjs && NOCOMPACT_URL=https://no-compact.vercel.app node scripts/nocompact-cli.mjs --mission ledger-idempotency-refactor` |
| **Security & Static Text Audit** | `git grep` secret scan, signed ledger claims, HSTS + CSP headers, `100x text lint`, and real Chromium E2E | `node verify/check.mjs` |

### How this meets the Contextmaxxing criteria

- **Use of long context:** Multi-step coding migrations break when long CI logs and browser traces overflow a `128K` context limit and force lossy summaries. NoCompact keeps source files, CI logs, browser traces, and Step-1 locks verbatim inside Savant's `4M` window over `previous_response_id`.
- **Technical execution:** Strictly live execution (`liveOnly: true`), HMAC-signed server-bound `usedTokensSoFar` and `stepIndex` claims preventing cap bypass or quadratic prefix double-counting, pre-parse `512 KB`/`64 KB` body guards, `32 KB` Snap diff bound, SSRF protection, HSTS + CSP headers, and `82.89%` test coverage.
- **Usefulness:** Lets developers run multi-file database-lock, RBAC/HMAC, and Redis Lua migrations step by step, paste custom modules or DevTools traces, inspect Snap verdicts before edits land, and download Markdown session logs.
- **Originality:** Pairs cached `previous_response_id` continuation (`$0.01/1M`) with an independent pre-write `subq-snap-1.3` safety check and a live side-by-side Split-Screen Comparison + Context Heartbeat Cost Meter.

### Honesty: limitations

- **Live API key required:** Without `SUBQ_API_KEY`, `/api/harness/start` and `/api/harness/step` intentionally return HTTP `503` instead of replaying mock turns.
- **Compaction comparison model:** Right-pane `128K Compactor` recall degradation (`100% -> 67% -> 33%`) computes deterministically via [`computeCompactionComparison`](src/lib/missions.ts) to illustrate constraint eviction beside live Savant runs rather than calling a second external `128K` model on every step.
- **HMAC-bound token accounting & Snap size guard:** `POST /api/harness/start` and `POST /api/harness/step` bind cumulative non-cached tokens and step numbers inside signed HMAC tokens (`ownershipToken`) with `24h` expiration (`exp`) before calling SubQ; [`verifyMutationWithSnapGate`](src/lib/subq-client.ts) fails closed (`passed: false`) if a single diff exceeds `32,000` characters.
- **Stateless turn state:** Active mission turns live in React state and HKDF-bound `nc_session` + `ownershipToken` without a backend database; export runs to Markdown when archiving sessions.

## How it works

```mermaid
flowchart LR
    U[Engineer / Judge] --> UI[NoCompact Split-Screen IDE]
    UI -->|Files + CI Logs + Browser Traces + Invariants| START[POST /api/harness/start]
    START --> SAVANT[SubQ Savant 1.4 /v1/responses store:true]
    SAVANT -->|Proposed Unified Diff| SNAP[SubQ Snap 1.3 /v1/systemone Gate]
    SNAP -->|Probability + Verdict| LEDGER[ledger-state.mjs compactedTurns=0]
    LEDGER --> UI
    UI -->|Step 2..50+ previous_response_id + ownershipToken| STEP[POST /api/harness/step]
    STEP -->|KV Cached Prefix Read| SAVANT
```

### One live multi-turn run, measured

```mermaid
sequenceDiagram
    actor User as Engineer in Chrome (/workbench)
    participant API as Next.js /api/harness
    participant Savant as SubQ Savant 1.4 (/v1/responses)
    participant Snap as SubQ Snap 1.3 (/v1/systemone)
    User->>API: POST /api/harness/start (ledger-idempotency-refactor)
    API->>Savant: Step 1 full repo + CI logs + browser traces + pinned C1..C3
    Savant-->>API: nc_8e4bb708 · 4,523 tok ($0.0020) · patch src/settlement/idempotency.ts
    API->>Snap: verifyMutationWithSnapGate(C1..C3, diff)
    Snap-->>API: PASSED (98%) · compactedTurns: 0
    User->>API: POST /api/harness/step (Step 2 via previous_response_id + nc_session)
    API->>Savant: Step 2 command reusing cached Step-1 context
    Savant-->>API: 18,564 cumulative tok ($0.0067 total) · 4,608 KV cached tok · patch retry-worker.ts
    API->>Snap: verifyMutationWithSnapGate(C1..C3, Step-2 diff)
    Snap-->>API: PASSED (99%) · 128K Compactor recall drops to 67% vs 100% NoCompact
```

*Observed live on `https://no-compact.vercel.app` via real Chromium + SubQ APIs: `nc_8b1998bf` Step 1 (`ledger-idempotency-refactor`) completed in `86.3s` (`Snap gate PASSED 99%`), and Step 2 over `previous_response_id` completed in `94.6s` (`compactedTurns: 0`, `5,376` cached tokens, `Snap PASSED`); locally CLI `auth-rbac-migration` (`nc_a65410b9`) achieved `compactedTurns: 0`, Step 1 `Snap PASSED`, and Step 2 `640` cached tokens (`Snap PASSED`).*

### Source & invariant map

| Surface / Invariant | What it enforces | Exact source |
| --- | --- | --- |
| **Zero-compaction ledger** | Enforces `compactedTurns === 0`, integer bounds `(0, 3_900_000]`, overflow refusal, `sealLedger` | [`ledger-state.mjs`](src/lib/ledger-state.mjs) |
| **Exhaustive model checker** | Checks all `14` reachable states and `14` transitions (`0` violations) | [`check.mjs`](verify/check.mjs) |
| **Mission corpora & browser traces** | `3` multi-file missions (`files`, `ciTestLogs`, `browserTraces`, `pinnedConstraints`) & compaction simulator | [`missions.ts`](src/lib/missions.ts) |
| **Savant + Snap Safety Gate client** | Chained `/v1/responses` calls (`store: true`), SSE stream error recovery, `32 KB` fail-closed Snap diff gate | [`subq-client.ts`](src/lib/subq-client.ts) · [`subq-parsers.ts`](src/lib/subq-parsers.ts) |
| **Stateless HMAC API & CLI** | HKDF `nc_session` + `ownershipToken` isolation, `60 KB` UTF-8 trace guard, `maxDuration = 300`, terminal CLI | [`start/route.ts`](src/app/api/harness/start/route.ts) · [`step/route.ts`](src/app/api/harness/step/route.ts) · [`session-auth.ts`](src/lib/session-auth.ts) · [`nocompact-cli.mjs`](scripts/nocompact-cli.mjs) |

## HTTP API and routes

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ ok: true, subqConfigured, liveOnly: true, zeroCompaction: true, defaultModels: { savant: "subq-savant-1.4", snap: "subq-snap-1.3" } }` |
| `GET` | `/api/presets` | Lists all `3` curated coding agent missions with Step-3 compaction simulation stats |
| `POST` | `/api/harness/start` | Starts Step 1 live Savant + Snap turn (`maxDuration = 300`), supports optional `<= 60 KB` `extraContext`, rejects `demoOnly: true` / `replay_*` (`400`), missing key (`503`) |
| `POST` | `/api/harness/step` | Executes chained Step `2..500` via `previous_response_id` (`maxDuration = 300`), enforces `prevUsed < HARNESS_BUDGET_CAP`, rejects mismatched session/`ownershipToken` (`403`) |

## Curated benchmark missions

| Mission ID | Domain | Files & Pinned Locks | Step-3 Simulated 128K Recall |
| --- | --- | --- | ---: |
| `ledger-idempotency-refactor` | Distributed Payments Agent | `3` files · `3` locks + CI + browser trace | `33%` vs `100%` |
| `auth-rbac-migration` | Security Migration Agent | `3` files · `3` locks + CI + HAR trace | `33%` vs `100%` |
| `rate-limiter-lua-swap` | Distributed Systems Agent | `1` file · `3` locks + CI + burst trace | `33%` vs `100%` |

## Configuration

Copy [`.env.example`](.env.example) to `.env.local`. Never commit `.env.local`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SUBQ_API_KEY` | *(required)* | Server-side SubQ API key from [console.subq.ai](https://console.subq.ai) |
| `SUBQ_BASE_URL` | `https://api.subq.ai/v1` | SubQ REST endpoint |
| `SESSION_SECRET` | *(recommended)* | Dedicated secret for stateless HKDF `nc_session` & `ownershipToken` signing (`>= 16` chars) |
| `NOCOMPACT_URL` | `http://127.0.0.1:3000` | Target URL used by `verify/live-e2e.mjs` and `scripts/nocompact-cli.mjs` |

## Deploy to Vercel (Free Hobby Plan)

NoCompact deploys directly on **Vercel Hobby (`$0/month`)** with Fluid Compute `maxDuration = 300` on both `/api/harness/start` and `/api/harness/step`:

1. Push to a public GitHub repository (never commit `.env.local`).
2. Import the repository in [vercel.com](https://vercel.com) -> **Add New Project** (Next.js preset, Node.js `>=20`).
3. Add **Environment Variables**: `SUBQ_API_KEY`, `SUBQ_BASE_URL` (`https://api.subq.ai/v1`), and a generated `SESSION_SECRET`. *(Do NOT add `GITHUB_TOKEN`; NoCompact does not call GitHub.)*
4. Click **Deploy** (enable Fluid Compute under Project Settings -> Functions for `300s` execution headroom).

## Repository layout

```text
src/
  app/
    page.tsx                  Ribbon dark engineering hero & telemetry mixer (/)
    how-it-works/page.tsx     Zero-compaction mechanics & invariants (/how-it-works)
    pipeline/page.tsx         Savant + Snap Safety Gate breakdown (/pipeline)
    pitch/page.tsx            8-slide Coral presentation deck (/pitch)
    workbench/page.tsx        Split-screen IDE & Context Heartbeat workbench (/workbench)
    api/                      /api/health, /api/presets, /api/harness/start, /api/harness/step
    globals.css               Hallmark Ribbon & Coral theme tokens
  components/                 LandingPage, WorkbenchClient, PitchDeckClient, Navbar, Footer
  lib/                        ledger-state.mjs, missions.ts, preset-view-data.ts, session-auth.ts, subq-client.ts, subq-parsers.ts
  types/                      NoCompact TypeScript contracts
scripts/nocompact-cli.mjs     Standalone CLI harness verifying compactedTurns === 0 & Snap gating
tests/                        Vitest ledger, parser, API route isolation, and React UI test suites
verify/                       check.mjs (14-state BFS), live-e2e.mjs, ledger.tsv, history.tsv, red/, mutation/
assets/                       Verified desktop (1440x900) and mobile (390x844@2x) Chrome screenshots
.github/workflows/checks.yml  CI pipeline (typecheck, lint, test, check.mjs, build)
```

---

<p align="center">
  Built for <b>The Contextmaxxing Competition</b> on <a href="https://subq.ai">SubQ Savant 1.4 &amp; SubQ Snap 1.3</a> · <a href="LICENSE">MIT License</a><br>
  <sub><b>NoCompact</b>: zero summarization, full codebase fidelity across every agent turn.</sub>
</p>

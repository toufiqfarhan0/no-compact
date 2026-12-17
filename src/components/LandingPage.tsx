'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { LiveMissionSpec } from '@/lib/preset-view-data';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface LandingPageProps {
  specs: LiveMissionSpec[];
  subqOnline: boolean;
}

export function LandingPage({ specs, subqOnline }: LandingPageProps) {
  const [repoDepth, setRepoDepth] = useState<number>(85);
  const [logRetention, setLogRetention] = useState<number>(100);
  const [snapStrictness, setSnapStrictness] = useState<number>(75);
  const [autoHalt, setAutoHalt] = useState<boolean>(true);
  const [simPlaying, setSimPlaying] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Subtle 2 AM horizon & horizontal token ribbon stream (paused offscreen & reduced motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let running = true;
    let cachedW = canvas.clientWidth || 1200;
    let cachedH = canvas.clientHeight || 720;

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              running = entries.some((e) => e.isIntersecting);
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(canvas);

    const streaks = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 47) % 1600,
      y: 40 + ((i * 89) % 540),
      len: 38 + (i % 5) * 26,
      speed: 0.4 + (i % 4) * 0.25,
      warm: i % 6 === 0,
    }));

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || cachedW;
      const ch = canvas.clientHeight || cachedH;
      cachedW = cw;
      cachedH = ch;
      const bw = Math.round(cw * dpr);
      const bh = Math.round(ch * dpr);
      if (cw > 0 && ch > 0 && (canvas.width !== bw || canvas.height !== bh)) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvasSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncCanvasSize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', syncCanvasSize, { passive: true });

    const renderFrame = (time: number) => {
      const w = cachedW;
      const h = cachedH;
      ctx.clearRect(0, 0, w, h);

      // Soft horizon amber radial bloom near low hills
      const grad = ctx.createRadialGradient(w * 0.34, h * 0.78, 12, w * 0.34, h * 0.78, w * 0.42);
      grad.addColorStop(0, 'rgba(237, 185, 128, 0.14)');
      grad.addColorStop(1, 'rgba(4, 8, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Faint low ridge silhouette
      ctx.fillStyle = '#02040a';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) {
        const y = h * 0.8 + Math.sin(x * 0.004) * 22 + Math.cos(x * 0.011) * 10;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Subtle drifting ribbons matching Ribbon aesthetic
      ctx.lineCap = 'round';
      for (const s of streaks) {
        const x = (s.x + time * 0.03 * s.speed) % (w + 160) - 80;
        ctx.strokeStyle = s.warm ? 'rgba(255, 205, 141, 0.22)' : 'rgba(156, 165, 177, 0.08)';
        ctx.lineWidth = s.warm ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(x, s.y);
        ctx.lineTo(x + s.len, s.y);
        ctx.stroke();
      }
    };

    renderFrame(0);
    if (prefersReduced) {
      return () => {
        window.removeEventListener('resize', syncCanvasSize);
        ro?.disconnect();
        observer?.disconnect();
      };
    }

    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      if (!running) return;
      renderFrame(time);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncCanvasSize);
      ro?.disconnect();
      observer?.disconnect();
    };
  }, []);

  const step3DropPct = Math.round(
    (specs.reduce((a, s) => a + s.step3Comparison.compactingRecallPct, 0) / Math.max(1, specs.length)),
  );
  const faderItems = [
    { id: 'repo-fader', name: 'Source tree', value: repoDepth, setter: setRepoDepth },
    { id: 'log-fader', name: 'CI logs', value: logRetention, setter: setLogRetention },
    { id: 'gate-fader', name: 'Snap gate', value: snapStrictness, setter: setSnapStrictness },
  ];

  // Dynamic Bezier paths controlled by live repoDepth / logRetention sliders
  const curveHorizonX = Math.round(280 + (repoDepth / 100) * 160);
  const retainedY = Math.round(35 + (1 - logRetention / 100) * 35);

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar activeRoute="home" subqOnline={subqOnline} />

      <main id="main-content">
        {/* Band 1: Night Canvas Hero + Machined Hardware Control Surface */}
        <section
          className="relative overflow-hidden py-16 md:py-24"
          style={{
            background: 'linear-gradient(180deg, var(--color-sky-top) 0%, #040913 56%, var(--color-sky-low) 100%)',
          }}
        >
          <canvas
            ref={canvasRef}
            width={1600}
            height={780}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-95"
          />

          <div className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-5 md:grid-cols-12 md:gap-8 md:px-16">
            {/* Left Columns 1..7 */}
            <div className="md:col-span-7">
              <h1
                className="text-[46px] text-[var(--color-ink)] md:text-[96px]"
                style={{ maxWidth: '11ch', textShadow: '0 1px 24px rgba(0,2,5,0.6)' }}
              >
                Full code, full logs, no fade.
              </h1>
              <p className="mt-6 max-w-[38ch] text-[18px] leading-[1.45] text-[var(--color-muted)] md:text-[22px]">
                Run coding agents uncompacted across SubQ Savant&rsquo;s 4M-token window, with every file mutation checked against Step-1 invariants by SubQ Snap.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link href="/workbench" className="ribbon-btn ribbon-btn-primary">
                  Open live harness
                </Link>
                <a href="#compaction-curve" className="ribbon-btn">
                  Inspect compaction curve
                </a>
              </div>
            </div>

            {/* Right Columns 8..12: Machined Context Telemetry Instrument */}
            <div className="md:col-span-5 md:flex md:justify-end">
              <div className="ribbon-chassis w-full max-w-[432px] p-6">
                <div className="flex items-center justify-between pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="ribbon-display text-[22px] font-medium text-[var(--color-ink)]">
                      Context mixer
                    </span>
                    <span
                      aria-hidden="true"
                      className="ribbon-led h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: simPlaying ? 'var(--color-amber-hi)' : 'var(--color-accent)',
                        boxShadow: '0 0 8px rgba(237,185,128,0.6)',
                      }}
                    />
                  </div>
                  <span className="text-[13px] text-[var(--color-muted)]">Zero compaction</span>
                </div>

                {/* Recessed 3-fader bed */}
                <div className="ribbon-bed grid grid-cols-3 gap-4 p-5">
                  {faderItems.map((fader) => (
                    <div key={fader.id} className="flex flex-col items-center">
                      <span className="num text-[13px] font-medium text-[var(--color-ink-2)]">
                        {fader.value}%
                      </span>
                      <div className="relative mt-3 flex h-[146px] w-12 items-center justify-center rounded-md focus-within:ring-2 focus-within:ring-[var(--color-focus)]">
                        <div className="ribbon-fader-ticks pointer-events-none absolute inset-y-2 left-1 w-2 opacity-60" />
                        <div className="ribbon-fader-ticks pointer-events-none absolute inset-y-2 right-1 w-2 opacity-60" />

                        {/* Sunk Amber Glow Track */}
                        <div className="relative h-full w-2.5 overflow-hidden rounded-full bg-[#000103] shadow-inner">
                          <div
                            className="absolute inset-x-0 bottom-0 rounded-full transition-all duration-200"
                            style={{
                              height: `${fader.value}%`,
                              background: 'linear-gradient(180deg, #edb980 0%, #c58a55 100%)',
                              boxShadow: '0 0 10px rgba(244,183,115,0.55)',
                            }}
                          />
                        </div>

                        {/* Interactive accessible slider overlaid */}
                        <input
                          id={fader.id}
                          type="range"
                          min={20}
                          max={100}
                          value={fader.value}
                          onChange={(e) => fader.setter(Number(e.target.value))}
                          aria-label={fader.name}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                        />

                        {/* Brushed-metal visual knurled cap */}
                        <div
                          aria-hidden="true"
                          className="ribbon-knurled-cap pointer-events-none absolute h-6 w-8"
                          style={{ bottom: `calc(${fader.value}% - 12px)` }}
                        >
                          <div className="mx-auto mt-2.5 h-[2px] w-5 bg-[var(--color-accent)]" />
                        </div>
                      </div>
                      <label htmlFor={fader.id} className="mt-2.5 text-[13px] text-[var(--color-muted)]">
                        {fader.name}
                      </label>
                    </div>
                  ))}
                </div>

                {/* Retained invariant preview SVG curve */}
                <div className="mt-4 rounded-[12px] border border-[var(--color-rule)] bg-[#03060d] p-4">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--color-muted)]">Constraint retention</span>
                    <span className="num text-[var(--color-accent)]">{logRetention}% verbatim</span>
                  </div>
                  <svg viewBox="0 0 360 80" className="mt-2 h-16 w-full" role="img" aria-label="Invariant retention vs depth">
                    <path
                      d={`M 0 ${retainedY} Q 180 ${retainedY} 360 ${retainedY}`}
                      fill="none"
                      stroke="#edb980"
                      strokeWidth="2.5"
                    />
                    <path
                      d={`M 0 35 C 120 35, ${curveHorizonX - 100} 65, 360 74`}
                      fill="none"
                      stroke="#78818c"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={() => setSimPlaying((p) => !p)}
                  className="ribbon-btn mt-4 w-full"
                >
                  {simPlaying ? 'Pause live pulse preview' : 'Preview zero-compaction telemetry'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Three Channels / Synced App Frame */}
        <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-16 md:py-36">
          <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-6">
              <h2 className="text-[36px] text-[var(--color-ink)] md:text-[56px]">
                Three streams, zero loss.
              </h2>
              <p className="mt-4 max-w-[38ch] text-[18px] text-[var(--color-muted)]">
                Every source file, full CI stack log, and pinned rule stays live across every turn without silent summarization.
              </p>

              <ul className="mt-8 m-0 list-none divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)] p-0">
                {[
                  { title: 'Source files', desc: 'Unchunked repo context held whole across turns', val: `${repoDepth}%` },
                  { title: 'CI test logs', desc: 'Full assertion output never truncated at 128K', val: `${logRetention}%` },
                  { title: 'Snap invariant gate', desc: 'Checks diffs against Step-1 constraints before commit', val: `${snapStrictness}%` },
                ].map((item) => (
                  <li key={item.title} className="flex items-center justify-between gap-6 py-5">
                    <div>
                      <h3 className="text-[22px] text-[var(--color-ink)]">{item.title}</h3>
                      <p className="mt-1 text-[14px] text-[var(--color-muted)]">{item.desc}</p>
                    </div>
                    <span className="num ribbon-display text-[38px] text-[var(--color-ink)]">{item.val}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-center md:col-span-6">
              <div className="w-full max-w-[340px] rounded-[42px] border border-[#202731] bg-gradient-to-b from-[#070c16] to-[#03070e] p-3.5 shadow-2xl">
                <div className="rounded-[32px] border border-[#141b25] bg-[#010206] p-5">
                  <p className="m-0 text-[13px] text-[var(--color-muted)]">Live runner guard</p>
                  <p className="ribbon-display mt-1 text-[24px] text-[var(--color-ink)]">Step 1 -&gt; Step 50</p>

                  <div className="mt-5 space-y-2.5">
                    {specs.map((s) => (
                      <div
                        key={s.preset.id}
                        className="rounded-[10px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 py-2.5"
                      >
                        <p className="m-0 text-[14px] font-medium text-[var(--color-ink)]">{s.preset.title}</p>
                        <p className="num m-0 text-[12px] text-[var(--color-accent)]">
                          {s.initialTokens.toLocaleString()} initial tok · {s.preset.pinnedConstraints.length} invariants
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--color-rule)] pt-4">
                    <span className="text-[13px] text-[var(--color-ink-2)]">Halt on Step-1 violation</span>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Halt agent write on Step-1 constraint violation"
                      aria-checked={autoHalt}
                      onClick={() => setAutoHalt((v) => !v)}
                      className="relative h-6 w-11 rounded-full border border-[#2a313b] transition-colors after:absolute after:-inset-2.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
                      style={{ backgroundColor: autoHalt ? 'var(--color-accent)' : '#0c121b' }}
                    >
                      <span
                        className="block h-4 w-4 rounded-full bg-[#1d2228] transition-transform"
                        style={{ transform: autoHalt ? 'translateX(22px)' : 'translateX(2px)' }}
                      />
                    </button>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-center text-[13px] text-[var(--color-muted)]">
                Live telemetry and safety gate synced with hero mixer controls
              </p>
            </div>
          </div>
        </section>

        {/* Band 3: 21:9 Muted Night Horizon Photograph */}
        <section className="mx-auto max-w-[1440px] px-5 pb-24 md:px-16 md:pb-36">
          <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-12">
            <h2 className="text-[36px] text-[var(--color-ink)] md:col-span-6 md:text-[54px]">
              Early context stays in range.
            </h2>
            <p className="text-[18px] text-[var(--color-muted)] md:col-span-6">
              Compacting agents rewrite turn 2 into vague prose. NoCompact retains every exact file line, flag name, and assertion across the whole horizon.
            </p>
          </div>

          <div className="relative mt-10 overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#040812]">
            <img
              src="/images/night-train.jpg"
              alt="Illuminated night horizon rail representing uninterrupted Step 1 to Step 50+ context continuity"
              className="aspect-[21/9] w-full object-cover object-[50%_82%]"
              style={{ filter: 'brightness(1.38) contrast(1.12) saturate(0.88)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,9,15,0.45) 0%, rgba(6,9,15,0.06) 45%, rgba(6,9,15,0.82) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <div className="flex items-center gap-2.5 text-[13px] text-[var(--color-ink)]">
                <span className="h-2 w-2 rounded-full bg-[var(--color-accent)]" aria-hidden="true" />
                <span>Continuous Step 1 -&gt; Step 50+ horizon</span>
              </div>
              <span className="text-[12px] text-[var(--color-ink-2)]">
                Full source files, CI logs, and browser traces stay live with zero lossy summaries
              </span>
            </div>
          </div>
        </section>

        {/* Band 4: Compaction Collapse vs. Zero-Compaction Curve */}
        <section id="compaction-curve" className="mx-auto max-w-[1440px] px-5 pb-24 md:px-16 md:pb-36">
          <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-12">
            <h2 className="text-[36px] text-[var(--color-ink)] md:col-span-6 md:text-[54px]">
              Then summary agents forget.
            </h2>
            <p className="text-[18px] text-[var(--color-muted)] md:col-span-6">
              Empirical invariant recall across turn depth: by step 3, standard sliding-window compaction drops Step-1 invariants to {step3DropPct}%.
            </p>
          </div>

          <div className="mt-12 border-b border-[var(--color-rule)] pb-4">
            <svg viewBox="0 0 1200 240" className="h-[220px] w-full" role="img" aria-label="Invariant retention plot over turn depth">
              {/* Phase grid markers at 58% and 80% */}
              <line x1="696" y1="10" x2="696" y2="230" stroke="#202731" strokeWidth="1" />
              <line x1="960" y1="10" x2="960" y2="230" stroke="#202731" strokeWidth="1" />

              {/* Curve 1: NoCompact Savant 4M (flat 100% verbatim retention) */}
              <path
                d="M 20 34 L 1180 34"
                fill="none"
                stroke="#edb980"
                strokeWidth="3"
              />
              {/* Curve 2: SubQ Snap Gate Verification Coverage */}
              <path
                d="M 20 58 C 400 58, 700 62, 1180 58"
                fill="none"
                stroke="#ede9e1"
                strokeWidth="2"
              />
              {/* Curve 3: Compacting 128K Agent Collapse */}
              <path
                d="M 20 38 C 380 42, 650 135, 1180 205"
                fill="none"
                stroke="#9ca5b1"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
            </svg>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[58fr_22fr_20fr]">
            <div>
              <span className="inline-block h-0.5 w-6 bg-[var(--color-accent)] align-middle" />
              <span className="ml-2.5 text-[14px] text-[var(--color-ink)]">Step 1 -&gt; Full Uncompacted Stream (100%)</span>
            </div>
            <div>
              <span className="inline-block h-0.5 w-6 bg-[var(--color-ink)] align-middle" />
              <span className="ml-2.5 text-[14px] text-[var(--color-ink-2)]">Snap Gate Check (Continuous)</span>
            </div>
            <div>
              <span className="inline-block h-0.5 w-6 bg-[var(--color-muted)] align-middle" />
              <span className="ml-2.5 text-[14px] text-[var(--color-muted)]">128K Compaction ({step3DropPct}%)</span>
            </div>
          </div>
        </section>

        {/* Band 4B: Who Uses It, SubQ Architecture & Live Engineering Missions */}
        <section className="mx-auto max-w-[1440px] px-5 pb-24 md:px-16 md:pb-32">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="ribbon-chassis p-7 md:p-8">
              <p className="m-0 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--color-accent)]">
                Who uses NoCompact
              </p>
              <h2 className="mt-2 text-[28px] leading-[1.15] text-[var(--color-ink)]">
                Built for backend engineers and multi-turn agent harness teams.
              </h2>
              <p className="mt-3 text-[15px] leading-[1.55] text-[var(--color-muted)]">
                Standard coding assistants pass Step 1 cleanly, then fill their smaller 128K–200K memory with long test output and browser network traces. Once forced to summarize, they quietly rewrite your strict Step-1 rules into loose summaries and break invariants by Step 3.
              </p>
              <ul className="mt-5 m-0 list-none space-y-2.5 border-t border-[var(--color-rule)] pt-4 p-0 text-[14px] text-[var(--color-ink-2)]">
                <li>• <strong className="text-[var(--color-ink)]">Exact rules preserved across every turn:</strong> Keeps database row locks (<code className="font-mono text-[12.5px]">FOR UPDATE</code>), HMAC raw-byte signature checks, and atomic scripts intact through Step 50+.</li>
                <li>• <strong className="text-[var(--color-ink)]">Side-by-side live proof:</strong> View NoCompact&rsquo;s clean patch next to the exact Step-1 rules a 128K compacting agent forgets.</li>
                <li>• <strong className="text-[var(--color-ink)]">Live memory &amp; cost tracking:</strong> Watch memory fill, cached token reuse savings, and total spend update on every turn.</li>
              </ul>
            </div>

            <div className="ribbon-chassis p-7 md:p-8">
              <p className="m-0 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--color-accent)]">
                How it uses SubQ Savant &amp; Snap
              </p>
              <h2 className="mt-2 text-[28px] leading-[1.15] text-[var(--color-ink)]">
                Unbroken memory chaining plus a pre-write safety check.
              </h2>
              <p className="mt-3 text-[15px] leading-[1.55] text-[var(--color-muted)]">
                Turn 1 loads your source files, test logs, browser network errors, and up to 60 KB of pasted traces into SubQ Savant 1.4 within a hard 3.9M-token ceiling (<code className="font-mono text-[13px] text-[var(--color-accent)]">ledger-state.mjs</code>). Follow-up turns continue via <code className="font-mono text-[13px] text-[var(--color-ink)]">previous_response_id</code> reusing cached tokens at <code className="font-mono text-[13px] text-[var(--color-accent)]">$0.01 / 1M</code>, while SubQ Snap verifies every proposed edit against Step-1 rules before applying it.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--color-rule)] pt-4 text-[13px]">
                <div>
                  <p className="num m-0 font-semibold text-[var(--color-ink)]">$0.10 / 1M</p>
                  <p className="m-0 text-[12px] text-[var(--color-muted)]">Turn 1 input</p>
                </div>
                <div>
                  <p className="num m-0 font-semibold text-[var(--color-accent)]">$0.01 / 1M</p>
                  <p className="m-0 text-[12px] text-[var(--color-muted)]">Cached step reads</p>
                </div>
                <div>
                  <p className="num m-0 font-semibold text-[#34d399]">0 turns</p>
                  <p className="m-0 text-[12px] text-[var(--color-muted)]">Ever compacted</p>
                </div>
              </div>
            </div>
          </div>

          {/* All 3 Multi-File Coding Missions + CLI Entry */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {specs.map((spec) => (
              <div key={spec.preset.id} className="ribbon-chassis flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-medium text-[var(--color-accent)]">{spec.preset.domain}</span>
                    <span className="num text-[var(--color-muted)]">
                      {spec.preset.files.length} files · {spec.preset.pinnedConstraints.length} locks
                    </span>
                  </div>
                  <h3 className="mt-2 text-[19px] leading-[1.2] text-[var(--color-ink)]">
                    {spec.preset.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-[1.5] text-[var(--color-muted)]">
                    {spec.preset.summary}
                  </p>
                  <p className="mt-2.5 truncate font-mono text-[11.5px] text-[var(--color-ink-2)]">
                    {spec.preset.pinnedConstraints[0]}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-rule)] pt-3.5 text-[13px]">
                  <span className="num text-[#f29b9b]">
                    128K Step-3 recall: {spec.step3Comparison.compactingRecallPct}%
                  </span>
                  <Link
                    href={`/workbench?mission=${encodeURIComponent(spec.preset.id)}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--color-ink)] no-underline hover:text-[var(--color-accent)]"
                  >
                    <span>Launch mission</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="ribbon-chassis mt-6 flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-[13px]">
            <div>
              <span className="font-medium text-[var(--color-ink)]">Contextmaxxing Track:</span>{' '}
              <span className="text-[var(--color-accent)]">Best Agent Workflow ($5K) + Grand Prize ($20K)</span>
              <span className="mx-2 text-[var(--color-muted)]">·</span>
              <code className="font-mono text-[12px] text-[var(--color-ink-2)]">
                node scripts/nocompact-cli.mjs --mission ledger-idempotency-refactor
              </code>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/how-it-works" className="text-[var(--color-ink-2)] no-underline hover:text-[var(--color-ink)]">
                How it works
              </Link>
              <Link href="/pipeline" className="text-[var(--color-ink-2)] no-underline hover:text-[var(--color-ink)]">
                Pipeline telemetry
              </Link>
            </div>
          </div>
        </section>

        {/* Band 5: Monumental 4M Ceiling + Traveling Horizon Train Line */}
        <section
          className="relative overflow-hidden pt-24 pb-16"
          style={{
            background: 'linear-gradient(180deg, var(--color-paper) 0%, var(--color-sky-low) 100%)',
          }}
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-end gap-8 px-5 md:grid-cols-12 md:px-16">
            <div className="md:col-span-6">
              <h2 className="text-[36px] text-[var(--color-ink)] md:text-[54px]">
                Linear memory, verified writes.
              </h2>
              <p className="mt-4 max-w-[38ch] text-[18px] text-[var(--color-muted)]">
                Launch any coding mission live against SubQ Savant 1.4 and inspect step-by-step cached token savings.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/workbench" className="ribbon-btn ribbon-btn-primary">
                  Open Agent IDE
                </Link>
                <Link href="/pitch" className="ribbon-btn">
                  View pitch deck
                </Link>
              </div>
            </div>

            <div className="md:col-span-6 md:text-right">
              <p className="num ribbon-display m-0 text-[96px] leading-[0.85] text-[var(--color-ink)] md:text-[168px]">
                4M
              </p>
              <p className="mt-2 text-[22px] text-[var(--color-muted)] md:text-[28px]">
                tokens uncompacted
              </p>
            </div>
          </div>

          <div className="relative mt-20 border-b border-[rgba(168,187,200,0.22)]">
            <div className="ribbon-horizon-train" aria-hidden="true" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

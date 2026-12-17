'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import type { LiveMissionSpec } from '@/lib/preset-view-data';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface PitchDeckClientProps {
  specs: LiveMissionSpec[];
  subqOnline: boolean;
}

const SLIDE_COUNT = 8;

export function PitchDeckClient({ specs, subqOnline }: PitchDeckClientProps) {
  const [slide, setSlide] = useState(0);

  const go = useCallback((idx: number) => {
    setSlide(Math.max(0, Math.min(SLIDE_COUNT - 1, idx)));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#pitch-main" className="skip-link">
        Skip to main content
      </a>

      <Navbar activeRoute="pitch" subqOnline={subqOnline} />

      <main id="pitch-main" className="mx-auto max-w-[1440px] px-5 py-8 md:px-16 md:py-10">
        {/* Coral Slide Stage — consistent uniform desktop height */}
        <section
          aria-roledescription="presentation"
          aria-label="NoCompact Coral Pitch Deck"
          className="nc-coral-deck relative flex min-h-[580px] flex-col justify-between overflow-x-hidden rounded-[20px] border border-[#2d2d2d] p-5 md:h-[580px] md:p-10"
        >
          <div className="flex flex-1 flex-col justify-between overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2e2e2e] pb-4 text-[12px] text-[#b0b0b0] sm:text-[13px]">
              <span>NOCOMPACT · BEST AGENT WORKFLOW ($5K) + GRAND PRIZE ($20K)</span>
              <span className="num">
                {String(slide + 1).padStart(2, '0')} / {String(SLIDE_COUNT).padStart(2, '0')}
              </span>
            </div>

            <div className="my-auto py-4">
            {slide === 0 && (
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-[13px] font-semibold uppercase tracking-widest text-[#e85d5d]">
                  Zero-Compaction Agent Harness
                </p>
                <h1 className="nc-coral-display mt-3 text-[44px] leading-[0.95] text-[#f5f0e8] sm:text-[60px] md:text-[84px]">
                  NEVER SUMMARIZE AWAY STEP ONE
                </h1>
                <p className="mt-4 max-w-[40ch] text-[17px] text-[#d1cdc5]">
                  Stateful coding agents operating across a 4M-token SubQ Savant stream, gated before every file write by SubQ Snap.
                </p>
              </div>
              <div className="nc-coral-card rounded-[16px] p-7 md:col-span-5">
                <p className="text-[12px] font-bold uppercase text-[#6b6b6b]">WHY COMPACTION FAILS</p>
                <p className="nc-coral-display mt-3 text-[40px] leading-[1.0] text-[#1a1a1a]">
                  128K AGENTS FORGET EARLY INVARIANTS
                </p>
                <p className="mt-3 text-[14px] text-[#444]">
                  Compacting long CI logs overwrites critical architectural locks from Turn 1 into lossy prose.
                </p>
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="nc-coral-card rounded-[16px] p-8">
                <p className="text-[12px] font-bold uppercase text-[#e85d5d]">COMPACTING HARNESS (128K)</p>
                <h2 className="nc-coral-display mt-3 text-[52px] leading-none text-[#1a1a1a]">
                  33% RECALL AT STEP 3
                </h2>
                <p className="mt-4 text-[15px] text-[#333]">
                  Sliding summaries silently discard raw line numbers, pool release contracts, and HMAC raw-buffer constraints.
                </p>
              </div>
              <div className="rounded-[16px] border border-[#e85d5d] bg-[#e85d5d] p-8 text-[#1a1a1a]">
                <p className="text-[12px] font-bold uppercase">NOCOMPACT (SUBQ SAVANT 4M)</p>
                <h2 className="nc-coral-display mt-3 text-[52px] leading-none">
                  100% VERBATIM RETENTION
                </h2>
                <p className="mt-4 text-[15px] font-medium">
                  Full source files, test failures, and pinned rules stay live over previous_response_id with cached token billing.
                </p>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="nc-coral-card rounded-[16px] p-7">
                <p className="text-[12px] font-bold text-[#6b6b6b]">MAX WINDOW</p>
                <p className="nc-coral-display mt-3 text-[72px] leading-none text-[#e85d5d]">4.0M</p>
                <p className="mt-2 text-[14px] text-[#333]">Zero context summarization turns</p>
              </div>
              <div className="nc-coral-card rounded-[16px] p-7">
                <p className="text-[12px] font-bold text-[#6b6b6b]">PRE-MUTATION GUARD</p>
                <p className="nc-coral-display mt-3 text-[72px] leading-none text-[#1a1a1a]">SNAP 1.3</p>
                <p className="mt-2 text-[14px] text-[#333]">Checks every proposed diff vs Step 1</p>
              </div>
              <div className="nc-coral-card rounded-[16px] p-7">
                <p className="text-[12px] font-bold text-[#6b6b6b]">MISSIONS READY</p>
                <p className="nc-coral-display mt-3 text-[72px] leading-none text-[#1a1a1a]">{specs.length}</p>
                <p className="mt-2 text-[14px] text-[#333]">Live multi-file agent benchmarks</p>
              </div>
            </div>
          )}

          {slide === 3 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                ['01 / VERBATIM INGEST', 'Load full source files, failing test stderr, and pinned architectural constraints into Savant 1.4 without summarizing or truncating.'],
                ['02 / CACHED CHAIN', 'Extend each multi-step edit over previous_response_id so KV-cached prefixes cost $0.01 / 1M cached input tokens while keeping Step 1 verbatim.'],
                ['03 / SNAP GATE', 'SubQ Snap 1.3 scores every proposed diff strictly against Step-1 invariants before committing changes.'],
              ].map(([t, d]) => (
                <div key={t} className="nc-coral-card rounded-[16px] p-6">
                  <p className="text-[12px] font-bold uppercase text-[#e85d5d]">{t}</p>
                  <p className="mt-3 text-[15px] leading-[1.55] text-[#222]">{d}</p>
                </div>
              ))}
            </div>
          )}

          {slide === 4 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {specs.map((s) => (
                <div key={s.preset.id} className="nc-coral-card rounded-[16px] p-5">
                  <p className="text-[12px] font-bold uppercase text-[#e85d5d]">{s.preset.domain}</p>
                  <h3 className="nc-coral-display mt-2 text-[28px] leading-[1.04] text-[#1a1a1a]">
                    {s.preset.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[14px] text-[#333]">{s.preset.summary}</p>
                  <p className="mt-4 text-[13px] font-semibold text-[#1a1a1a]">
                    {s.preset.pinnedConstraints.length} pinned invariants checked live
                  </p>
                </div>
              ))}
            </div>
          )}

          {slide === 5 && (
            <div className="nc-coral-card rounded-[16px] p-8">
              <p className="text-[12px] font-bold uppercase text-[#e85d5d]">CACHED MEMORY PRICING</p>
              <h2 className="nc-coral-display mt-2 text-[52px] leading-none text-[#1a1a1a]">
                90% LOWER COST ON EVERY FOLLOW-UP TURN
              </h2>
              <p className="mt-4 max-w-[54ch] text-[15px] text-[#333]">
                By chaining each step through previous_response_id, NoCompact keeps your entire codebase loaded in SubQ Savant while paying $0.01 per million cached input tokens instead of $0.10.
              </p>
            </div>
          )}

          {slide === 6 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="nc-coral-card rounded-[16px] p-7">
                <p className="text-[12px] font-bold uppercase text-[#e85d5d]">FORMAL LEDGER INVARIANTS</p>
                <ul className="mt-4 space-y-2 text-[14px] text-[#222]">
                  <li>• compactedTurns strictly equals 0 across all steps</li>
                  <li>• Verbatim budget ledger rejects overflow cleanly (HTTP 400)</li>
                  <li>• HKDF-SHA256 stateless HMAC ownership per session turn</li>
                </ul>
              </div>
              <div className="rounded-[16px] border border-[#e85d5d] bg-[#e85d5d] p-7 text-[#1a1a1a]">
                <p className="text-[12px] font-bold uppercase">BEST AGENT WORKFLOW FIT</p>
                <h2 className="nc-coral-display mt-3 text-[44px] leading-none">
                  BUILT FOR LONG-HORIZON AGENTS
                </h2>
                <p className="mt-3 text-[15px] font-medium">
                  Directly addresses Judge Criterion #1: agents fail at step 4+ when early constraints are compacted out.
                </p>
              </div>
            </div>
          )}

          {slide === 7 && (
            <div className="nc-coral-card rounded-[16px] p-10 text-center">
              <h2 className="nc-coral-display text-[64px] leading-none text-[#1a1a1a]">
                RUN THE ZERO-COMPACTION IDE LIVE
              </h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-[16px] text-[#444]">
                Step through stateful migrations against SubQ Savant 1.4 and verify every write with SubQ Snap.
              </p>
              <div className="mt-7 flex justify-center gap-4">
                <Link
                  href="/workbench"
                  className="inline-flex min-h-[48px] items-center rounded-full bg-[#e85d5d] px-7 text-[15px] font-semibold text-[#141414] no-underline hover:bg-[#f27474]"
                >
                  Launch NoCompact IDE
                </Link>
              </div>
            </div>
          )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2e2e2e] pt-5">
            <button
              type="button"
              onClick={() => go(slide - 1)}
              disabled={slide === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#5a5a5a] bg-[#2a2a2a] px-5 text-[14px] font-medium text-[#f5f0e8] transition-colors hover:border-[#e85d5d] hover:bg-[#333333] disabled:cursor-not-allowed disabled:border-[#2e2e2e] disabled:bg-[#202020] disabled:text-[#757575]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Previous</span>
            </button>

            <div className="flex flex-wrap gap-2">
              {Array.from({ length: SLIDE_COUNT }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => go(idx)}
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    slide === idx ? 'bg-[#e85d5d]' : 'bg-[#4f4f4f] hover:bg-[#767676]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => go(slide + 1)}
              disabled={slide === SLIDE_COUNT - 1}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e85d5d] px-5 text-[14px] font-semibold text-[#141414] transition-colors hover:bg-[#f27474] disabled:cursor-not-allowed disabled:bg-[#3a2626] disabled:text-[#9c8686]"
            >
              <span>Next</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

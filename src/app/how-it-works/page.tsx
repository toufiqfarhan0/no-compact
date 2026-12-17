import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function HowItWorksPage() {
  const specs = buildLiveMissionSpecs();
  const subqOnline = getSubqConfig().configured;

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#how-main" className="skip-link">
        Skip to main content
      </a>
      <Navbar activeRoute="how-it-works" subqOnline={subqOnline} />

      <main id="how-main" className="mx-auto max-w-[1440px] px-5 py-16 md:px-16 md:py-24">
        <div className="max-w-[680px]">
          <h1 className="text-[42px] text-[var(--color-ink)] md:text-[62px]">
            Why compacting agents regress silently.
          </h1>
          <p className="mt-4 text-[18px] text-[var(--color-muted)]">
            Every summary pass strips raw flag names, row-locking ordering, and CI line numbers. By Turn 4, a 128K agent breaks Step-1 invariants it promised to keep.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="ribbon-chassis p-7">
            <h2 className="text-[24px] text-[var(--color-ink)]">Zero-compaction safety guarantees</h2>
            <p className="mt-2 text-[14px] text-[var(--color-ink-2)]">
              Enforced by <code className="font-mono text-[var(--color-accent)]">ledger-state.mjs</code> across every agent step:
            </p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[var(--color-muted)]">
              <li>• Compacted turns strictly stay at 0 across every follow-up step</li>
              <li>• Full repository and logs stay within the 3.9M-token ceiling without truncating</li>
              <li>• Closed sessions reject tampered or out-of-order step writes</li>
            </ul>
          </div>

          <div className="ribbon-chassis p-7">
            <h2 className="text-[24px] text-[var(--color-ink)]">SubQ Snap pre-mutation gate</h2>
            <p className="mt-3 text-[15px] text-[var(--color-ink-2)]">
              Before any candidate diff from SubQ Savant commits, <code className="font-mono text-[var(--color-accent)]">subq-snap-1.3</code> evaluates the unified diff strictly against every Step-1 invariant.
            </p>
          </div>
        </div>

        <section className="mt-16">
          <h2 className="text-[30px] text-[var(--color-ink)]">Configured agent missions</h2>
          <div className="mt-6 space-y-4">
            {specs.map((s) => (
              <div key={s.preset.id} className="ribbon-chassis flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <h3 className="text-[20px] text-[var(--color-ink)]">{s.preset.title}</h3>
                  <p className="mt-1 text-[14px] text-[var(--color-muted)]">{s.preset.summary}</p>
                </div>
                <Link href={`/workbench?mission=${s.preset.id}`} className="ribbon-btn ribbon-btn-primary text-[14px]">
                  Run live mission
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

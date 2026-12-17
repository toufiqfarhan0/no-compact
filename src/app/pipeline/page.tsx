import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { buildLiveMissionSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function PipelinePage() {
  const specs = buildLiveMissionSpecs();
  const subqOnline = getSubqConfig().configured;

  const stages = [
    {
      step: '01 / Seed Whole',
      title: 'Full repo + CI failure logs loaded once',
      body: 'Packs every file, test failure trace, and pinned Step-1 invariant verbatim into SubQ Savant 1.4 without chunking or summarization.',
    },
    {
      step: '02 / Stateful Execution',
      title: 'Uncompacted turns over previous_response_id',
      body: 'Follow-up coding steps extend the same cached Savant conversation linearly ($0.01/1M cached tokens) so Step-1 rules never evaporate.',
    },
    {
      step: '03 / Snap Safety Gate',
      title: 'Independent SubQ Snap 1.3 diff verification',
      body: 'Each proposed diff is gated by /v1/systemone against all Step-1/Step-2 invariants prior to commit.',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#pipe-main" className="skip-link">
        Skip to main content
      </a>
      <Navbar activeRoute="pipeline" subqOnline={subqOnline} />

      <main id="pipe-main" className="mx-auto max-w-[1440px] px-5 py-16 md:px-16 md:py-24">
        <div className="max-w-[680px]">
          <h1 className="text-[42px] text-[var(--color-ink)] md:text-[62px]">
            Zero-compaction harness architecture
          </h1>
          <p className="mt-4 text-[18px] text-[var(--color-muted)]">
            Every stage operates strictly live over /v1/responses and /v1/systemone with HMAC session ownership.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {stages.map((st) => (
            <div key={st.step} className="ribbon-chassis p-7">
              <span className="text-[13px] font-medium text-[var(--color-accent)]">{st.step}</span>
              <h2 className="mt-2 text-[22px] text-[var(--color-ink)]">{st.title}</h2>
              <p className="mt-3 text-[14px] text-[var(--color-ink-2)]">{st.body}</p>
            </div>
          ))}
        </div>

        <section className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          {specs.map((s) => (
            <div key={s.preset.id} className="ribbon-chassis flex flex-col justify-between p-6">
              <div>
                <span className="text-[13px] text-[var(--color-muted)]">{s.preset.domain}</span>
                <h3 className="mt-1.5 text-[22px] text-[var(--color-ink)]">{s.preset.title}</h3>
                <p className="mt-2 text-[14px] text-[var(--color-ink-2)]">{s.preset.summary}</p>
              </div>
              <div className="mt-6 border-t border-[var(--color-rule)] pt-4">
                <p className="num m-0 text-[13px] text-[var(--color-accent)]">
                  {s.initialTokens.toLocaleString()} tokens · {s.preset.pinnedConstraints.length} pinned invariants
                </p>
                <Link href={`/workbench?mission=${s.preset.id}`} className="ribbon-btn mt-4 w-full text-[13px]">
                  Launch mission
                </Link>
              </div>
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}

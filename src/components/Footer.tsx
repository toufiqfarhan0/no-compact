import Link from 'next/link';

export function Footer() {
  return (
    <footer
      className="border-t border-[var(--color-rule-2)] text-[var(--color-ink)]"
      style={{ background: 'linear-gradient(180deg, var(--color-band) 0%, var(--color-band-end) 100%)' }}
    >
      <div className="mx-auto max-w-[1440px] px-5 py-16 md:px-16">
        <div className="grid grid-cols-1 items-baseline gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="ribbon-display text-[36px] text-[var(--color-ink)] md:text-[52px]">
              Keep the first constraint alive.
            </p>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap gap-6 text-[14px] md:col-span-5 md:justify-end">
            <Link href="/workbench" className="text-[var(--color-ink-2)] underline decoration-white/20 underline-offset-4 hover:decoration-[var(--color-accent)]">
              Workbench IDE
            </Link>
            <Link href="/how-it-works" className="text-[var(--color-ink-2)] underline decoration-white/20 underline-offset-4 hover:decoration-[var(--color-accent)]">
              How it works
            </Link>
            <Link href="/pipeline" className="text-[var(--color-ink-2)] underline decoration-white/20 underline-offset-4 hover:decoration-[var(--color-accent)]">
              Pipeline
            </Link>
            <Link href="/pitch" className="text-[var(--color-ink-2)] underline decoration-white/20 underline-offset-4 hover:decoration-[var(--color-accent)]">
              Pitch deck
            </Link>
          </nav>
        </div>

        <p className="mt-10 border-t border-[var(--color-rule-2)] pt-6 text-[13px] text-[var(--color-muted-2)]">
          NoCompact · Built for The Contextmaxxing Competition on SubQ Savant 1.4 (/v1/responses previous_response_id) and SubQ Snap 1.3 (/v1/systemone).
        </p>
      </div>
    </footer>
  );
}

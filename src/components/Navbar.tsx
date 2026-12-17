'use client';

import { memo } from 'react';
import Link from 'next/link';
import { DownloadSimple } from '@phosphor-icons/react';

interface NavbarProps {
  activeRoute: 'home' | 'how-it-works' | 'workbench' | 'pipeline' | 'pitch';
  showWorkbenchControls?: boolean;
  subqOnline?: boolean;
  hasSession?: boolean;
  onExportSession?: () => void;
}

const LINKS = [
  { key: 'home' as const, label: 'Overview', href: '/' },
  { key: 'how-it-works' as const, label: 'How it works', href: '/how-it-works' },
  { key: 'pipeline' as const, label: 'Pipeline', href: '/pipeline' },
  { key: 'pitch' as const, label: 'Pitch', href: '/pitch' },
];

export const Navbar = memo(function Navbar({
  activeRoute,
  showWorkbenchControls = false,
  subqOnline = false,
  hasSession = false,
  onExportSession,
}: NavbarProps) {
  return (
    <header className="relative z-30 border-b border-[var(--color-rule-2)] bg-[#040810]/85 backdrop-blur-md">
      <div className="mx-auto flex min-h-[76px] max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 md:px-16">
        <Link
          href="/"
          className="ribbon-display inline-flex min-h-[44px] items-center text-[22px] font-medium text-[var(--color-ink)] no-underline"
        >
          NoCompact
        </Link>

        <div className="flex flex-wrap items-center gap-4 md:gap-8">
          <nav aria-label="Primary navigation" className="flex items-center gap-5 md:gap-7">
            {LINKS.map((item) => {
              const active = activeRoute === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className="inline-flex min-h-[44px] items-center text-[14px] font-medium transition-colors"
                  style={{
                    color: active ? 'var(--color-ink)' : 'var(--color-muted)',
                    textDecoration: 'underline',
                    textUnderlineOffset: '0.45em',
                    textDecorationColor: active ? 'var(--color-accent)' : 'transparent',
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {showWorkbenchControls && onExportSession ? (
            <div className="flex items-center gap-3">
              <span
                role="status"
                className="hidden items-center gap-2 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-1.5 text-[13px] text-[var(--color-ink-2)] sm:inline-flex"
              >
                <span
                  aria-hidden="true"
                  className="ribbon-led h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: subqOnline ? 'var(--color-accent)' : 'var(--color-muted)' }}
                />
                <span>{subqOnline ? 'Live SubQ API' : 'API key required'}</span>
              </span>
              <button
                type="button"
                onClick={onExportSession}
                disabled={!hasSession}
                className="ribbon-btn min-h-[42px] px-4 text-[13px]"
              >
                <DownloadSimple size={14} className="mr-1.5" aria-hidden="true" />
                <span>Export log</span>
              </button>
            </div>
          ) : (
            <Link href="/workbench" className="ribbon-btn min-h-[42px] px-5 text-[14px]">
              Open IDE
            </Link>
          )}
        </div>
      </div>
    </header>
  );
});

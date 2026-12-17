import type { Metadata } from 'next';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/figtree';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/bebas-neue/400.css';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: 'NoCompact — Zero-Compaction 4M-Token Agent Harness & Context Telemetry IDE',
  description:
    'Stateful multi-step coding agents running uncompacted inside SubQ Savant 1.4 4M-token memory with real-time SubQ Snap invariant verification before every write.',
  icons: {
    icon: '/icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

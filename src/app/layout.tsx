import type { Metadata } from 'next';
import { Bebas_Neue, Figtree, Instrument_Sans, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-display',
});

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-pitch-display',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-pitch-body',
});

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
    <html
      lang="en"
      className={`${instrumentSans.variable} ${figtree.variable} ${jetbrainsMono.variable} ${bebasNeue.variable} ${inter.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}

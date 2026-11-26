import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'OMNI DOMINUS — Multimodal Biomedical Intelligence',
  description:
    'Multimodal AI Biomedical Intelligence, Physiological Signal Acquisition & Pathogen Evidence Platform.',
  openGraph: {
    title: 'OMNI DOMINUS — Multimodal Biomedical Intelligence',
    description:
      'Multimodal AI Biomedical Intelligence, Physiological Signal Acquisition & Pathogen Evidence Platform.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OMNI DOMINUS — Multimodal Biomedical Intelligence',
    description:
      'Multimodal AI Biomedical Intelligence, Physiological Signal Acquisition & Pathogen Evidence Platform.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt"
      className={`${plusJakarta.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

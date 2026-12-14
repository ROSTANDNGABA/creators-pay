import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Polices auto-hébergées (paquets @fontsource-variable) : aucun appel à Google Fonts au build ni à l'exécution.
const manrope = localFont({ src: '../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', variable: '--font-manrope', weight: '200 800', display: 'swap' });
const inter = localFont({ src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', variable: '--font-inter', weight: '100 900', display: 'swap' });

export const metadata: Metadata = { title: 'Creators Pay · Administration', robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${manrope.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}

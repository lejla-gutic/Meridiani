import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@meridiani/components/style.css';
import './globals.css';
import { gameText } from './gameText';

// Next pisavo prenese ob gradnji in jo streže sam; latin-ext vsebuje č, š in ž
const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: gameText.metadata.title,
  description: gameText.metadata.description,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="sl" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

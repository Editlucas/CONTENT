import type { Metadata, Viewport } from 'next';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'CONTENT OS', template: '%s · CONTENT OS' },
  description: 'Planeje, crie, aprove, publique e analise conteúdo em um só lugar.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#101114',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

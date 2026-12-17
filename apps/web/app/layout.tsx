import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';
import './theme.css';
import './auth.css';
import './reference-style.css';
import './workspace.css';
import './tailwind.css';
import './floo-hero.css';
import './typography.css';
import { ThemeRestore } from './theme-toggle';

export const metadata: Metadata = {
  title: 'KnowBack',
  description: 'Uma nova forma de preservar o conhecimento empresarial.',
  icons: { icon: { url: '/brand/symbol-dark.png?v=5', type: 'image/png' } },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <ThemeRestore />
        {children}
      </body>
    </html>
  );
}


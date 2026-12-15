import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './styles.css';
import './theme.css';
import './auth.css';
import './reference-style.css';
import { ThemeRestore } from './theme-toggle';

export const metadata: Metadata = { title: 'KnowBack — O conhecimento fica', description: 'Uma nova forma de preservar o conhecimento empresarial.' };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="pt-BR"><body><ThemeRestore />{children}</body></html>; }

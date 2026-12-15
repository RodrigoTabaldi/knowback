import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { AccountPanel } from './session-panel';
import { BrandLogo } from '../brand-logo';
import { ThemeToggle } from '../theme-toggle';

export default function AreaPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') {
    return (
      <main className="auth-layout">
        <div className="auth-card">
          <h1>Acesso indisponível</h1>
          <p>O acesso não está habilitado nesta instalação.</p>
          <Link href="/">Voltar ao início</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="auth-layout">
      <div className="auth-card workspace-card">
        <div className="workspace-topbar">
          <Link className="auth-brand" href="/" aria-label="Início da KnowBack">
            <BrandLogo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="auth-context-icon" aria-hidden="true">
          <Building2 size={19} />
        </div>
        <h1>Sua conta</h1>
        <AccountPanel />
      </div>
    </main>
  );
}

import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { BrandLogo } from '../brand-logo';
import { PasswordResetForm } from './reset-form';

export default function PasswordResetPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') {
    return (
      <main className="auth-layout">
        <div className="auth-card">
          <h1>Recuperação indisponível</h1>
          <p>O acesso não está habilitado nesta instalação.</p>
          <Link href="/">Voltar ao início</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-layout">
      <div className="auth-card">
        <Link className="auth-brand" href="/" aria-label="Início da KnowBack">
          <BrandLogo />
        </Link>
        <div className="auth-context-icon" aria-hidden="true">
          <KeyRound size={19} />
        </div>
        <h1>Recuperar senha</h1>
        <p>Informe seu e-mail verificado para receber um link de redefinição.</p>
        <PasswordResetForm />
        <div className="auth-links-row">
          <Link className="auth-back" href="/entrar">
            Voltar ao login
          </Link>
          <Link className="auth-back" href="/">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}

import Link from 'next/link';
import { UserPlus } from 'lucide-react';
import { BrandLogo } from '../brand-logo';
import { RegisterForm } from './register-form';

export default function RegisterPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') {
    return (
      <main className="auth-layout">
        <div className="auth-card">
          <h1>Cadastro indisponível</h1>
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
          <UserPlus size={19} />
        </div>
        <h1>Criar conta na KnowBack</h1>
        <p>Comece a preservar e revisar o conhecimento da sua empresa.</p>
        <RegisterForm />
        <div className="auth-links-row">
          <Link className="auth-back" href="/entrar">
            Já tenho conta
          </Link>
          <Link className="auth-back" href="/">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}

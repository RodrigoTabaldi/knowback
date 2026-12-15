import Link from 'next/link';
import { LoginForm } from './login-form';
import { BrandLogo } from '../brand-logo';
import { KeyRound } from 'lucide-react';

export default function LoginPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') {
    return <main className="auth-layout"><div className="auth-card"><h1>Acesso indisponível</h1><p>O acesso não está habilitado nesta instalação.</p><Link href="/">Voltar ao início</Link></div></main>;
  }
  return <main className="auth-layout"><div className="auth-card"><Link className="auth-brand" href="/" aria-label="Início da KnowBack"><BrandLogo /></Link><div className="auth-context-icon" aria-hidden="true"><KeyRound size={19} /></div><h1>Boas-vindas de volta</h1><p>Entre com sua conta KnowBack.</p><LoginForm /><div className="auth-links-row"><Link className="auth-back" href="/cadastrar">Criar conta</Link><Link className="auth-back" href="/recuperar-senha">Esqueci minha senha</Link><Link className="auth-back" href="/">Voltar ao início</Link></div></div></main>;
}

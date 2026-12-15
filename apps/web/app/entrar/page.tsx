import Link from 'next/link';
import { LoginForm } from './login-form';

export default function LoginPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') {
    return <main className="auth-layout"><div className="auth-card"><h1>Acesso indisponível</h1><p>O acesso não está habilitado nesta instalação.</p><Link href="/">Voltar ao início</Link></div></main>;
  }
  return <main className="auth-layout"><div className="auth-card"><Link className="auth-brand" href="/">knowback<span>.</span></Link><h1>Boas-vindas de volta</h1><p>Entre com sua conta KnowBack.</p><LoginForm /><Link className="auth-back" href="/">Voltar ao início</Link></div></main>;
}

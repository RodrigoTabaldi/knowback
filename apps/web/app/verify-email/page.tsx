import Link from 'next/link';
import { VerificationForm } from './verification-form';

export default function VerifyEmailPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') return <main className="auth-layout"><div className="auth-card"><h1>Acesso indisponível</h1><p>A verificação não está habilitada nesta instalação.</p><Link href="/">Voltar ao início</Link></div></main>;
  return <main className="auth-layout"><div className="auth-card"><Link className="auth-brand" href="/">knowback<span>.</span></Link><h1>Confirmar e-mail</h1><VerificationForm /><Link className="auth-back" href="/entrar">Ir para acesso</Link></div></main>;
}

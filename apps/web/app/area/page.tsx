import Link from 'next/link';
import { AccountPanel } from './session-panel';

export default function AreaPage() {
  if (process.env.NEXT_PUBLIC_IDENTITY_ENABLED !== 'true') return <main className="auth-layout"><div className="auth-card"><h1>Acesso indisponível</h1><p>O acesso não está habilitado nesta instalação.</p><Link href="/">Voltar ao início</Link></div></main>;
  return <main className="auth-layout"><div className="auth-card"><Link className="auth-brand" href="/">knowback<span>.</span></Link><h1>Sua conta</h1><AccountPanel /></div></main>;
}

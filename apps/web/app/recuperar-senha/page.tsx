import Link from 'next/link';
import { SmokeyBackground } from '../../components/ui/login-form';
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
    <main className="relative min-h-screen w-full overflow-hidden bg-[#08080d] flex items-center justify-center p-4">
      <SmokeyBackground color="#6D28D9" backdropBlurAmount="sm" />
      <div className="relative z-10 w-full flex items-center justify-center">
        <PasswordResetForm />
      </div>
    </main>
  );
}

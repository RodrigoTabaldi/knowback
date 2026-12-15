'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

export function VerificationForm() {
  const token = useRef('');
  const initialized = useRef(false);
  const [state, setState] = useState<'loading' | 'ready' | 'submitting' | 'success' | 'invalid' | 'error'>('loading');
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const value = new URL(window.location.href).searchParams.get('token') ?? '';
    window.history.replaceState(null, '', window.location.pathname);
    if (/^[A-Za-z0-9_-]{43}$/.test(value)) { token.current = value; setState('ready'); }
    else setState('invalid');
  }, []);
  async function verify() {
    setState('submitting');
    try {
      const response = await fetch('/api/identity/verify-email', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token.current }) });
      if (!response.ok) { setState('error'); return; }
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'verified' in body && body.verified === true) { token.current = ''; setState('success'); }
      else { token.current = ''; setState('invalid'); }
    } catch { setState('error'); }
  }
  if (state === 'loading') return <p role="status">Preparando confirmação…</p>;
  if (state === 'success') return <p className="verify-success" role="status"><CheckCircle2 size={18} aria-hidden="true" />E-mail confirmado. Agora você pode entrar.</p>;
  if (state === 'invalid') return <p role="alert">O link de confirmação é inválido, expirou ou já foi utilizado.</p>;
  return <><p>{state === 'error' ? 'Não foi possível confirmar o e-mail. Tente novamente.' : 'Confirme seu endereço de e-mail para acessar sua conta.'}</p><button className="auth-submit verify-button" type="button" disabled={state === 'submitting'} onClick={verify}>{state === 'submitting' ? <><LoaderCircle className="button-spinner" size={17} aria-hidden="true" />Confirmando...</> : <>Confirmar e-mail</>}</button></>;
}

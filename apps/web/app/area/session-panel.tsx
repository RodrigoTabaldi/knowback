'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CreateOrganization } from './create-organization';

type State = 'loading' | 'authenticated' | 'unauthenticated' | 'error' | 'signing-out';

export function AccountPanel() {
  const [state, setState] = useState<State>('loading');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/identity/session', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(response => setState(response.ok ? 'authenticated' : response.status === 401 ? 'unauthenticated' : 'error'))
      .catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, []);
  async function logout() {
    setState('signing-out');
    try {
      const response = await fetch('/api/identity/logout', { method: 'POST', credentials: 'same-origin' });
      setState(response.ok ? 'unauthenticated' : 'error');
    } catch { setState('error'); }
  }
  if (state === 'loading') return <p role="status">Verificando sessão…</p>;
  if (state === 'unauthenticated') return <><p>Sua sessão não está ativa.</p><Link href="/entrar">Entrar na conta</Link></>;
  if (state === 'error') return <><p role="alert">Não foi possível verificar sua conta. Tente novamente.</p><button className="auth-submit" type="button" onClick={() => window.location.reload()}>Tentar novamente</button></>;
  return <><p role="status">Sessão ativa. As áreas de trabalho estão em desenvolvimento.</p><CreateOrganization /><button className="auth-submit" type="button" disabled={state === 'signing-out'} onClick={logout}>{state === 'signing-out' ? 'Saindo…' : 'Sair da conta'}</button></>;
}

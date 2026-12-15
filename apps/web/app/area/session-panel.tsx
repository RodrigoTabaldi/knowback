'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CreateOrganization } from './create-organization';
import { OrganizationsList } from './organizations-list';
import { AcceptInvitation } from './invitation-form';

type State = 'loading' | 'authenticated' | 'unauthenticated' | 'error' | 'signing-out';

export function AccountPanel() {
  const [state, setState] = useState<State>('loading');
  const [revision, setRevision] = useState(0);
  const [userId, setUserId] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/identity/session', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) { setState(response.status === 401 ? 'unauthenticated' : 'error'); return; }
        const data: unknown = await response.json();
        if (!data || typeof data !== 'object' || !('userId' in data) || typeof data.userId !== 'string' || !data.userId) throw new Error('Invalid response');
        setUserId(data.userId); setState('authenticated');
      })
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
  return <><p role="status">Sessão ativa. As áreas de trabalho estão em desenvolvimento.</p><OrganizationsList revision={revision} userId={userId} /><AcceptInvitation onJoined={() => setRevision(value => value + 1)} /><CreateOrganization onCreated={() => setRevision(value => value + 1)} /><button className="auth-submit" type="button" disabled={state === 'signing-out'} onClick={logout}>{state === 'signing-out' ? 'Saindo…' : 'Sair da conta'}</button></>;
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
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
        if (!response.ok) {
          setState(response.status === 401 ? 'unauthenticated' : 'error');
          return;
        }
        const data: unknown = await response.json();
        if (!data || typeof data !== 'object' || !('userId' in data) || typeof data.userId !== 'string' || !data.userId) {
          throw new Error('Invalid response');
        }
        setUserId(data.userId);
        setState('authenticated');
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, []);

  async function logout(allDevices = false) {
    setState('signing-out');
    try {
      const response = await fetch(allDevices ? '/api/identity/logout-all' : '/api/identity/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      setState(response.ok ? 'unauthenticated' : 'error');
    } catch {
      setState('error');
    }
  }

  if (state === 'loading') return <p role="status">Verificando sessão…</p>;
  if (state === 'unauthenticated') {
    return (
      <div className="workspace-empty-session">
        <p>Sua sessão não está ativa.</p>
        <div className="auth-links-row">
          <Link className="auth-submit" href="/entrar">
            Entrar na conta
          </Link>
          <Link className="auth-back" href="/cadastrar">
            Criar conta
          </Link>
        </div>
      </div>
    );
  }
  if (state === 'error') {
    return (
      <>
        <p className="auth-error" role="alert">
          Não foi possível verificar sua conta. Tente novamente.
        </p>
        <button className="auth-submit" type="button" onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      </>
    );
  }

  return (
    <div className="workspace-shell">
      <div className="workspace-status-bar">
        <p role="status" className="workspace-status-text">
          <span className="eyebrow-dot" aria-hidden="true" />
          Sessão ativa. As áreas de trabalho estão em desenvolvimento.
        </p>
        <div className="workspace-session-actions">
          <button
            className="workspace-ghost-btn"
            type="button"
            disabled={state === 'signing-out'}
            onClick={() => void logout(false)}
          >
            <LogOut size={15} aria-hidden="true" />
            {state === 'signing-out' ? 'Saindo…' : 'Sair da conta'}
          </button>
          <button
            className="workspace-ghost-btn workspace-danger-btn"
            type="button"
            disabled={state === 'signing-out'}
            onClick={() => void logout(true)}
          >
            <ShieldAlert size={15} aria-hidden="true" />
            Encerrar todas as sessões
          </button>
        </div>
      </div>

      <OrganizationsList revision={revision} userId={userId} />

      <div className="workspace-onboarding-grid">
        <AcceptInvitation onJoined={() => setRevision(value => value + 1)} />
        <CreateOrganization onCreated={() => setRevision(value => value + 1)} />
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Building2, LogOut, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../brand-logo';
import { ThemeToggle } from '../theme-toggle';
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

  if (state !== 'authenticated') {
    return (
      <div className="auth-layout">
        <div className="auth-card">
          <div className="workspace-topbar">
            <Link className="auth-brand" href="/" aria-label="Início da KnowBack">
              <BrandLogo />
            </Link>
            <ThemeToggle />
          </div>
          <div className="auth-context-icon" aria-hidden="true">
            <Building2 size={19} />
          </div>
          <h1>Sua conta</h1>
          {state === 'loading' && <p role="status">Verificando sessão…</p>}
          {state === 'unauthenticated' && (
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
          )}
          {state === 'error' && (
            <>
              <p className="auth-error" role="alert">
                Não foi possível verificar sua conta. Tente novamente.
              </p>
              <button className="auth-submit" type="button" onClick={() => window.location.reload()}>
                Tentar novamente
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-topbar-inner">
          <div className="app-topbar-left">
            <Link className="app-brand" href="/" aria-label="Início da KnowBack">
              <BrandLogo />
            </Link>
            <span className="app-divider" aria-hidden="true">/</span>
            <h1 className="app-page-title">Espaço de Trabalho</h1>
            <span role="status" className="sr-only">Sessão ativa</span>
          </div>

          <div className="app-topbar-right">
            <ThemeToggle />
            <button
              className="workspace-ghost-btn"
              type="button"
              disabled={state !== 'authenticated'}
              onClick={() => void logout(false)}
            >
              <LogOut size={14} aria-hidden="true" />
              Sair da conta
            </button>
            <button
              className="workspace-ghost-btn workspace-danger-btn"
              type="button"
              disabled={state !== 'authenticated'}
              onClick={() => void logout(true)}
            >
              <ShieldAlert size={14} aria-hidden="true" />
              Encerrar todas as sessões
            </button>
          </div>
        </div>
      </header>

      <div className="app-body">
        <OrganizationsList revision={revision} userId={userId} />

        <details className="app-onboarding-accordion" open>
          <summary>Criar nova empresa ou aceitar código de convite</summary>
          <div className="workspace-onboarding-grid">
            <AcceptInvitation onJoined={() => setRevision(value => value + 1)} />
            <CreateOrganization onCreated={() => setRevision(value => value + 1)} />
          </div>
        </details>
      </div>
    </div>
  );
}

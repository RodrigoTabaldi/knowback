'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { BrandLogo } from '../brand-logo';
import { ThemeToggle } from '../theme-toggle';
import { CreateOrganization } from './create-organization';
import { Organization, OrganizationsList, isManagerialRole } from './organizations-list';
import { AcceptInvitation } from './invitation-form';
import { NavSection, TopBar, scrollToSection } from './top-bar';

type State = 'loading' | 'authenticated' | 'unauthenticated' | 'error' | 'signing-out';

export function AccountPanel() {
  const [state, setState] = useState<State>('loading');
  const [revision, setRevision] = useState(0);
  const [userId, setUserId] = useState('');
  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [orgError, setOrgError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  useEffect(() => {
    if (state !== 'authenticated') return;
    const controller = new AbortController();
    setOrgError(false);
    fetch('/api/organizations', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(
            item =>
              item &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              typeof item.slug === 'string' &&
              typeof item.role === 'string',
          )
        ) {
          throw new Error('Invalid response');
        }
        setOrganizations(data);
        setSelectedId(current => (current && data.some(o => o.id === current) ? current : (data[0]?.id ?? null)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setOrgError(true);
      });
    return () => controller.abort();
  }, [state, revision]);

  const focusSearch = useCallback(() => scrollToSection('memoria', 'knowledge-search'), []);
  const focusComposer = useCallback(() => scrollToSection('memoria', 'knowledge-entry-title'), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        focusSearch();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusSearch]);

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

  const activeOrg = organizations?.find(o => o.id === selectedId) ?? null;
  const managerial = activeOrg ? isManagerialRole(activeOrg.role) : false;
  const sections = useMemo<NavSection[]>(() => {
    if (!activeOrg) return [];
    return [
      { id: 'visao-geral', label: 'Visão geral' },
      { id: 'memoria', label: 'Memória' },
      { id: 'assistente', label: 'Assistente' },
      { id: 'continuidade', label: 'Continuidade' },
      ...(managerial ? [{ id: 'equipe', label: 'Equipe' }] : []),
    ];
  }, [activeOrg, managerial]);

  if (state !== 'authenticated') {
    return (
      <div className="kb-app kb-gate">
        <div className="kb-ambient" aria-hidden="true" />
        <div className="kb-gate-card">
          <div className="kb-gate-top">
            <Link className="kb-brand" href="/" aria-label="Início da KnowBack">
              <BrandLogo />
            </Link>
            <ThemeToggle />
          </div>
          <span className="kb-gate-icon" aria-hidden="true">
            <KeyRound size={18} />
          </span>
          <h1>Sua conta</h1>
          {(state === 'loading' || state === 'signing-out') && (
            <p role="status" className="kb-muted">
              {state === 'loading' ? 'Verificando sessão…' : 'Encerrando sessão…'}
            </p>
          )}
          {state === 'unauthenticated' && (
            <div className="kb-gate-body">
              <p className="kb-muted">Sua sessão não está ativa.</p>
              <div className="kb-row">
                <Link className="kb-btn kb-btn-primary" href="/entrar">
                  Entrar na conta
                </Link>
                <Link className="kb-btn kb-btn-ghost" href="/cadastrar">
                  Criar conta
                </Link>
              </div>
            </div>
          )}
          {state === 'error' && (
            <div className="kb-gate-body">
              <p className="kb-alert" role="alert">
                Não foi possível verificar sua conta. Tente novamente.
              </p>
              <button className="kb-btn kb-btn-primary" type="button" onClick={() => window.location.reload()}>
                Tentar novamente
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="kb-app">
      <div className="kb-ambient" aria-hidden="true" />
      <TopBar
        organizations={organizations}
        activeOrg={activeOrg}
        sections={sections}
        busy={false}
        onSelectOrg={setSelectedId}
        onAddCompany={() => scrollToSection('empresas', 'invitation-token')}
        onSearch={focusSearch}
        onCreate={focusComposer}
        onLogout={allDevices => void logout(allDevices)}
      />
      <h1 className="sr-only">Sua conta</h1>
      <span role="status" className="sr-only">
        Sessão ativa
      </span>

      <div className="kb-main">
        <OrganizationsList
          organizations={organizations}
          error={orgError}
          activeOrg={activeOrg}
          userId={userId}
          onCompose={focusComposer}
        />

        <section id="empresas" className="kb-section kb-companies" aria-labelledby="companies-title">
          <header className="kb-section-head">
            <h2 id="companies-title">{organizations && organizations.length === 0 ? 'Comece por uma empresa' : 'Outras empresas'}</h2>
            <p>Entre com um código recebido de um administrador ou crie um espaço novo para a sua equipe.</p>
          </header>
          <div className="kb-companies-grid">
            <AcceptInvitation onJoined={() => setRevision(value => value + 1)} />
            <CreateOrganization onCreated={() => setRevision(value => value + 1)} />
          </div>
        </section>
      </div>
    </div>
  );
}

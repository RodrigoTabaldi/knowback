'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BrandLogo } from '../brand-logo';
import { ThemeToggle } from '../theme-toggle';
import { SmokeyBackground } from '../../components/ui/login-form';
import { Organization } from './organizations-list';
import { KnowBackDashboard } from '../../components/ui/knowback-dashboard';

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
      <div className="relative min-h-screen w-full overflow-hidden bg-[#08080d] flex items-center justify-center p-4">
        <SmokeyBackground color="#6D28D9" backdropBlurAmount="sm" />
        <div className="relative z-10 w-full max-w-md p-10 space-y-7 bg-[#13101b]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <Link
              className="mb-5 inline-flex items-center [&_.brand-logo]:h-12 [&_.brand-logo_img]:h-12 [&_.brand-logo_img]:w-auto [&_.brand-logo-dark]:!block [&_.brand-logo-light]:!hidden"
              href="/"
              aria-label="Início da KnowBack"
            >
              <BrandLogo />
            </Link>
            <h1 className="text-2xl font-bold text-[#f7f5ff] tracking-tight">Sua conta</h1>
            {state === 'unauthenticated' && (
              <p className="mt-1.5 text-sm text-[#bcb8ca]">Sua sessão não está ativa.</p>
            )}
          </div>
          {(state === 'loading' || state === 'signing-out') && (
            <p role="status" className="text-center text-sm text-[#bcb8ca]">
              {state === 'loading' ? 'Verificando sessão…' : 'Encerrando sessão…'}
            </p>
          )}
          {state === 'unauthenticated' && (
            <div className="space-y-6">
              <Link
                className="w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl !text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#13101b] focus:ring-[#a982ff] transition-all duration-300"
                href="/entrar"
              >
                Entrar na conta
              </Link>
              <div className="flex items-center justify-between gap-3 pt-4 text-xs border-t border-white/10">
                <Link
                  className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-[#7c3aed]/20 border border-white/10 hover:border-[#a982ff]/50 !text-[#d7c5ff] hover:!text-white font-medium transition-all duration-200"
                  href="/cadastrar"
                >
                  Criar conta
                </Link>
                <Link
                  className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 !text-[#bcb8ca] hover:!text-white font-medium transition-all duration-200"
                  href="/"
                >
                  Voltar ao início
                </Link>
              </div>
            </div>
          )}
          {state === 'error' && (
            <div className="space-y-5 text-center">
              <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2" role="alert">
                Não foi possível verificar sua conta. Tente novamente.
              </p>
              <button
                className="w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl text-white font-semibold transition-all duration-300 cursor-pointer"
                type="button"
                onClick={() => window.location.reload()}
              >
                Tentar novamente
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <KnowBackDashboard
      userId={userId}
      organizations={organizations}
      orgError={orgError}
      selectedId={selectedId}
      onSelectOrg={setSelectedId}
      onRefreshOrgs={() => setRevision(value => value + 1)}
      onLogout={allDevices => void logout(allDevices)}
      signingOut={false}
    />
  );
}

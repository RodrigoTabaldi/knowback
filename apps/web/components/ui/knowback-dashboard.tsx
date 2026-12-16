'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Building2, GraduationCap, Home, MessagesSquare, Settings, Sparkles, Plus, Search, LogOut } from 'lucide-react';
import { BrandLogo } from '../../app/brand-logo';
import { ThemeToggle } from '../../app/theme-toggle';
import { Organization, OrganizationsList, isManagerialRole } from '../../app/area/organizations-list';
import { CreateOrganization } from '../../app/area/create-organization';
import { AcceptInvitation } from '../../app/area/invitation-form';

interface Props {
  userId: string;
  organizations: Organization[] | null;
  orgError: boolean;
  selectedId: string | null;
  onSelectOrg: (id: string) => void;
  onRefreshOrgs: () => void;
  onLogout: (allDevices: boolean) => void;
  signingOut: boolean;
}

const sections = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'empresas', label: 'Empresas', icon: Building2 },
  { id: 'conhecimento', label: 'Conhecimento', icon: BookOpen },
  { id: 'assistente', label: 'Assistente', icon: Sparkles },
  { id: 'aprendizado', label: 'Aprendizado', icon: GraduationCap },
  { id: 'continuidade', label: 'Continuidade', icon: MessagesSquare },
  { id: 'administracao', label: 'Administração', icon: Settings },
];

function navigate(section: string, focusId?: string) {
  if (window.location.hash !== `#${section}`) window.location.hash = section;
  if (focusId) window.setTimeout(() => document.getElementById(focusId)?.focus(), 100);
}

export function KnowBackDashboard({ userId, organizations, orgError, selectedId, onSelectOrg, onRefreshOrgs, onLogout, signingOut }: Props) {
  const [section, setSection] = useState('inicio');
  useEffect(() => {
    const sync = () => setSection(window.location.hash.slice(1) || 'inicio');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        navigate('conhecimento', 'knowledge-search');
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const activeOrg = organizations?.find(org => org.id === selectedId) ?? null;
  const managerial = activeOrg && isManagerialRole(activeOrg.role);
  const available = sections.filter(item => item.id === 'inicio' || item.id === 'empresas' || (activeOrg && (item.id !== 'administracao' && item.id !== 'aprendizado' || managerial)));
  const current = available.some(item => item.id === section) ? section : 'inicio';

  return (
    <div className="kb-app workspace-redesign" data-section={current}>
      {current === 'inicio' && <div className="workspace-home-motion" aria-hidden="true"><video autoPlay muted loop playsInline preload="auto"><source src="/brand/fundo-animado.webm" type="video/webm" /></video></div>}
      <header className="workspace-header">
        <div className="workspace-header-main">
          <a className="workspace-brand" href="#inicio" aria-label="KnowBack, início"><BrandLogo /></a>
          <div className="workspace-org">
            <Building2 size={16} aria-hidden="true" />
            <select aria-label="Selecionar empresa" value={activeOrg?.id ?? ''} onChange={event => onSelectOrg(event.target.value)}>
              {organizations?.length ? organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>) : <option value="">Nenhuma empresa</option>}
            </select>
          </div>
          <nav className="workspace-nav" aria-label="Navegação do espaço de trabalho">
            {available.map(item => <a key={item.id} href={`#${item.id}`} aria-current={current === item.id ? 'page' : undefined}>{item.label}</a>)}
          </nav>
          <div className="workspace-header-actions">
            {activeOrg && <button type="button" className="workspace-search" onClick={() => navigate('conhecimento', 'knowledge-search')}><Search size={16} /> <span>Buscar na memória</span><kbd>Ctrl K</kbd></button>}
            {activeOrg && activeOrg.role !== 'viewer' && <button type="button" className="kb-btn kb-btn-primary" onClick={() => navigate('conhecimento', 'knowledge-entry-title')}><Plus size={16} /> <span>Novo registro</span></button>}
            <ThemeToggle />
            <details className="workspace-account"><summary aria-label="Conta" title="Conta"> <span aria-hidden="true">{userId.slice(0, 1).toUpperCase()}</span></summary><div><p>Sessão ativa</p><button type="button" disabled={signingOut} onClick={() => onLogout(false)}><LogOut size={15} /> Sair da conta</button><button type="button" disabled={signingOut} onClick={() => onLogout(true)}>Encerrar todas as sessões</button></div></details>
          </div>
        </div>
      </header>
      <main className="workspace-content">
        {current === 'empresas' ? <section className="workspace-companies"><header className="kb-section-head"><h1>Empresas</h1><p>Crie uma empresa ou participe de uma equipe usando um código de convite.</p></header><div className="workspace-company-grid"><div className="kb-panel"><CreateOrganization onCreated={onRefreshOrgs} /></div><div className="kb-panel"><AcceptInvitation onJoined={onRefreshOrgs} /></div></div></section> : <OrganizationsList organizations={organizations} error={orgError} activeOrg={activeOrg} userId={userId} section={current} onCompose={() => navigate('conhecimento', 'knowledge-entry-title')} />}
        {!activeOrg && current === 'inicio' && organizations?.length === 0 && <div className="workspace-company-grid"><div className="kb-panel"><CreateOrganization onCreated={onRefreshOrgs} /></div><div className="kb-panel"><AcceptInvitation onJoined={onRefreshOrgs} /></div></div>}
      </main>
    </div>
  );
}

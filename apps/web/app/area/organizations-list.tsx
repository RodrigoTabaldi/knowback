'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Home,
  MessageSquareText,
  Plus,
  Search,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { CreateInvitation } from './invitation-form';
import { KnowledgePanel } from './knowledge-panel';
import { LearningPathsPanel } from './learning-paths-panel';
import { MembersStructurePanel } from './members-structure-panel';
import { AssistantPanel } from './assistant-panel';

interface Organization {
  id: string;
  name: string;
  slug: string;
  role: string;
}
interface Interview {
  id: string;
  reason: string;
  status: string;
  can_edit: boolean;
}
interface Answer {
  id: string;
  question: string;
  answer: string;
}

type WorkspaceTab = 'all' | 'overview' | 'structure' | 'memory' | 'assistant' | 'quick' | 'risk';

const TABS: { id: Exclude<WorkspaceTab, 'all'>; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'Visão Geral', icon: Home },
  { id: 'structure', label: 'Departamentos & Cargos', icon: Users },
  { id: 'memory', label: 'Memória Corporativa', icon: BookOpen },
  { id: 'assistant', label: 'Assistente IA', icon: Sparkles },
  { id: 'quick', label: 'Registro Rápido', icon: Zap },
  { id: 'risk', label: 'Risco & Continuidade', icon: AlertTriangle },
];

const reasons: Record<string, string> = {
  departure: 'Desligamento',
  role_change: 'Mudança de cargo',
  vacation: 'Férias',
  leave: 'Afastamento',
  transfer: 'Transferência',
  replacement: 'Substituição',
  project_end: 'Encerramento de projeto',
};
const statuses: Record<string, string> = {
  draft: 'Rascunho',
  in_progress: 'Em andamento',
  completed: 'Concluída',
  cancelled: 'Cancelada',
};
const roleLabels: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  manager: 'Gerente',
  reviewer: 'Revisor',
  contributor: 'Colaborador',
  member: 'Membro',
  viewer: 'Visualizador',
};

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('') || 'KB';
}

function InterviewDetails({
  organizationId,
  interview,
  onChange,
}: {
  organizationId: string;
  interview: Interview;
  onChange: () => void;
}) {
  const [answers, setAnswers] = useState<Answer[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const base = `/api/organizations/${encodeURIComponent(organizationId)}/continuity-interviews/${encodeURIComponent(interview.id)}`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${base}/answers`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(item => item && typeof item.id === 'string' && typeof item.question === 'string' && typeof item.answer === 'string')
        ) {
          throw new Error('Invalid response');
        }
        setAnswers(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Não foi possível carregar as respostas.');
      });
    return () => controller.abort();
  }, [base, revision]);

  async function post(path: string, body: object) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${base}/${path}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error('Request failed');
      setRevision(value => value + 1);
      onChange();
      return true;
    } catch {
      setError('Não foi possível salvar. Verifique seu acesso e tente novamente.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await post('answers', { question: data.get('question'), answer: data.get('answer') })) form.reset();
  }

  return (
    <section className="interview-details-box" aria-label="Detalhes da entrevista">
      <h4>Respostas</h4>
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      {answers === null ? (
        <p>Carregando respostas…</p>
      ) : answers.length === 0 ? (
        <p className="module-empty">Sem respostas registradas.</p>
      ) : (
        <dl className="answers-list">
          {answers.map(item => (
            <div key={item.id}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="interview-actions">
        {interview.can_edit && interview.status === 'draft' && (
          <button className="workspace-action-btn" type="button" disabled={busy} onClick={() => void post('status', { status: 'in_progress' })}>
            Iniciar entrevista
          </button>
        )}
        {interview.can_edit && (interview.status === 'draft' || interview.status === 'in_progress') && (
          <button
            className="workspace-ghost-btn workspace-danger-btn"
            type="button"
            disabled={busy}
            onClick={() => void post('status', { status: 'cancelled' })}
          >
            Cancelar entrevista
          </button>
        )}
      </div>
      {interview.can_edit && interview.status === 'in_progress' && (
        <>
          <form className="auth-form" onSubmit={addAnswer}>
            <label htmlFor="question">Pergunta</label>
            <input id="question" name="question" maxLength={2000} required />
            <label htmlFor="answer">Resposta</label>
            <textarea id="answer" name="answer" maxLength={20000} required />
            <button className="auth-submit" disabled={busy}>
              Salvar resposta
            </button>
          </form>
          <button
            className="workspace-action-btn"
            type="button"
            disabled={busy}
            onClick={() => void post('status', { status: 'completed' })}
          >
            Concluir entrevista
          </button>
        </>
      )}
    </section>
  );
}

function Workspace({ organization, userId }: { organization: Organization; userId: string }) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('all');
  const [interviews, setInterviews] = useState<Interview[] | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  const [selectedInterview, setSelectedInterview] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setActiveTab('memory');
        requestAnimationFrame(() => document.getElementById('knowledge-search')?.focus());
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/organizations/${encodeURIComponent(organization.id)}/continuity-interviews`, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(
            item =>
              item &&
              typeof item.id === 'string' &&
              typeof item.reason === 'string' &&
              typeof item.status === 'string' &&
              typeof item.can_edit === 'boolean',
          )
        ) {
          throw new Error('Invalid response');
        }
        setInterviews(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [organization.id, revision]);

  async function createInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get('reason');
    setBusy(true);
    setCreateError('');
    try {
      const response = await fetch(`/api/organizations/${encodeURIComponent(organization.id)}/continuity-interviews`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjectUserId: userId, reason }),
      });
      if (!response.ok) throw new Error('Request failed');
      setRevision(value => value + 1);
    } catch {
      setCreateError('Não foi possível criar a entrevista. Verifique seu acesso e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  const isManagerial = ['owner', 'admin'].includes(organization.role);
  const show = (tab: Exclude<WorkspaceTab, 'all'>) => activeTab === 'all' || activeTab === tab;
  const activeInterviews = interviews?.filter(i => i.status === 'draft' || i.status === 'in_progress').length ?? 0;
  const completedInterviews = interviews?.filter(i => i.status === 'completed').length ?? 0;

  return (
    <section className="workspace-active" aria-labelledby="workspace-title">
      <div className="workspace-nav-shell">
        <nav className="workspace-tabs-bar" aria-label="Módulos do espaço de trabalho">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`workspace-tab${isCurrent ? ' is-active' : ''}`}
                aria-pressed={isCurrent}
                onClick={() => setActiveTab(isCurrent ? 'all' : tab.id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="workspace-header-actions">
          <button
            type="button"
            className="workspace-search-shortcut"
            onClick={() => {
              setActiveTab('memory');
              document.getElementById('knowledge-search')?.focus();
            }}
          >
            <Search size={14} aria-hidden="true" />
            <span>Buscar na memória…</span>
            <kbd>⌘&nbsp;K</kbd>
          </button>
          <button
            type="button"
            className="workspace-primary-cta"
            onClick={() => {
              setActiveTab('quick');
              document.getElementById('knowledge-entry-title')?.focus();
            }}
          >
            <Plus size={15} aria-hidden="true" />
            Novo Registro
          </button>
        </div>
      </div>

      <h2 id="workspace-title" className="sr-only">
        Empresa selecionada: {organization.name}
      </h2>

      <div className="workspace-two-col">
        <div className="workspace-main-col">
          {(activeTab === 'overview' || activeTab === 'assistant') && (
            <AssistantPanel organizationId={organization.id} organizationName={organization.name} />
          )}

          {(show('memory') || show('quick') || activeTab === 'overview') && (
            <div id="modulo-conhecimento" className="workspace-module">
              <KnowledgePanel organizationId={organization.id} role={organization.role} />
            </div>
          )}

          {(show('structure') || activeTab === 'overview') && isManagerial && (
            <MembersStructurePanel organizationId={organization.id} />
          )}

          {show('risk') && isManagerial && <LearningPathsPanel organizationId={organization.id} />}

          {(show('risk') || activeTab === 'overview') && (
            <section id="modulo-entrevistas" className="workspace-module" aria-labelledby="interviews-title">
              <div className="module-header">
                <span className="module-icon" aria-hidden="true">
                  <MessageSquareText size={18} />
                </span>
                <div>
                  <h3 id="interviews-title">Entrevistas de transferência</h3>
                  <p className="module-subtitle">Registre conhecimento crítico em desligamentos, férias ou mudanças de cargo.</p>
                </div>
              </div>

              {error ? (
                <p className="auth-error" role="alert">
                  Não foi possível carregar as entrevistas. Verifique seu acesso e atualize a página.
                </p>
              ) : interviews === null ? (
                <p>Carregando entrevistas…</p>
              ) : interviews.length === 0 ? (
                <p className="module-empty">Nenhuma entrevista disponível para você.</p>
              ) : (
                <ul className="workspace-list">
                  {interviews.map(interview => (
                    <li key={interview.id}>
                      <span>
                        {reasons[interview.reason] ?? 'Transferência'} — {statuses[interview.status] ?? 'Estado desconhecido'}
                      </span>
                      <button className="workspace-action-btn" type="button" onClick={() => setSelectedInterview(interview.id)}>
                        Abrir entrevista
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {!error &&
                interviews
                  ?.filter(interview => interview.id === selectedInterview)
                  .map(interview => (
                    <InterviewDetails
                      key={interview.id}
                      organizationId={organization.id}
                      interview={interview}
                      onChange={() => setRevision(value => value + 1)}
                    />
                  ))}

              <form className="auth-form" onSubmit={createInterview}>
                <label htmlFor="transfer-reason">Motivo da transferência</label>
                <select id="transfer-reason" name="reason" defaultValue="vacation">
                  {Object.entries(reasons).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {createError && (
                  <p className="auth-error" role="alert">
                    {createError}
                  </p>
                )}
                <button className="auth-submit" type="submit" disabled={busy}>
                  {busy ? 'Criando…' : 'Criar minha entrevista'}
                </button>
              </form>
              <p className="field-help">Não informe senhas nem dados pessoais desnecessários. O criador da entrevista também pode ler as respostas.</p>
            </section>
          )}
        </div>

        <aside className="workspace-side-col" aria-label="Ficha de continuidade e convites">
          <section className="workspace-module continuity-summary-card">
            <h3>Risco de Continuidade</h3>
            <p className="module-subtitle">Indicadores reais de {organization.name}</p>
            <div className="continuity-metrics">
              <div className="continuity-metric-row">
                <span>Entrevistas ativas</span>
                <span className="status-pill">{activeInterviews}</span>
              </div>
              <div className="continuity-metric-row">
                <span>Entrevistas concluídas</span>
                <span className="status-pill">{completedInterviews}</span>
              </div>
              <div className="continuity-metric-row">
                <span>Seu papel</span>
                <span className="status-pill">{roleLabels[organization.role] ?? organization.role}</span>
              </div>
            </div>
            <button
              type="button"
              className="workspace-primary-cta"
              style={{ width: '100%', marginTop: '14px' }}
              onClick={() => setActiveTab('risk')}
            >
              Gerenciar Entrevistas
            </button>
          </section>

          {isManagerial && (
            <div id="modulo-convites" className="workspace-module">
              <CreateInvitation organizationId={organization.id} />
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

export function OrganizationsList({ revision, userId }: { revision: number; userId: string }) {
  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError(false);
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
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [revision]);

  const activeOrg = organizations?.find(o => o.id === selectedId) ?? null;

  return (
    <section className="app-workspace-container" aria-labelledby="organizations-title">
      <div className="org-switcher-bar">
        <h2 id="organizations-title" className="sr-only">
          Suas empresas
        </h2>

        {error ? (
          <p className="auth-error" role="alert">
            Não foi possível carregar suas empresas. Atualize a página para tentar novamente.
          </p>
        ) : organizations === null ? (
          <p>Carregando empresas…</p>
        ) : organizations.length === 0 ? (
          <p className="module-empty">Você ainda não participa de uma empresa. Crie uma empresa abaixo para começar.</p>
        ) : (
          <div className="org-switcher-inline">
            {activeOrg && (
              <button
                type="button"
                className="org-pill-trigger"
                aria-expanded={switcherOpen}
                onClick={() => setSwitcherOpen(v => !v)}
              >
                <span className="org-initials">{initials(activeOrg.name)}</span>
                <span className="org-pill-name">{activeOrg.name}</span>
                <span className="online-dot" aria-hidden="true" />
                <ChevronDown size={14} aria-hidden="true" />
              </button>
            )}
            <div className={`org-switcher-chips${switcherOpen ? ' is-open' : ''}`}>
              {organizations.map(organization => {
                const isSelected = organization.id === selectedId;
                return (
                  <button
                    key={organization.id}
                    className={`org-chip-btn${isSelected ? ' is-active' : ''}`}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedId(organization.id);
                      setSwitcherOpen(false);
                    }}
                  >
                    <span>
                      {organization.name} ({organization.slug})
                    </span>
                    <span className="sr-only">Selecionar {organization.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {activeOrg && <Workspace key={activeOrg.id} organization={activeOrg} userId={userId} />}
    </section>
  );
}

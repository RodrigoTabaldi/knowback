'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Building2, MessageSquareText } from 'lucide-react';
import { CreateInvitation } from './invitation-form';
import { KnowledgePanel } from './knowledge-panel';
import { LearningPathsPanel } from './learning-paths-panel';
import { MembersStructurePanel } from './members-structure-panel';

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
  const [interviews, setInterviews] = useState<Interview[] | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  const [selectedInterview, setSelectedInterview] = useState<string | null>(null);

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

  return (
    <section className="workspace-active" aria-labelledby="workspace-title">
      <div className="workspace-active-header">
        <div>
          <span className="status-pill">{roleLabels[organization.role] ?? organization.role}</span>
          <h2 id="workspace-title">Empresa selecionada: {organization.name}</h2>
        </div>
        <nav className="workspace-quick-nav" aria-label="Atalhos da empresa">
          <a href="#modulo-conhecimento">Conhecimento</a>
          <a href="#modulo-entrevistas">Entrevistas</a>
          {isManagerial && <a href="#modulo-trilhas">Trilhas</a>}
          {isManagerial && <a href="#modulo-equipe">Equipe</a>}
          {isManagerial && <a href="#modulo-convites">Convites</a>}
        </nav>
      </div>

      {isManagerial && (
        <div id="modulo-convites" className="workspace-module">
          <CreateInvitation organizationId={organization.id} />
        </div>
      )}

      <div id="modulo-conhecimento" className="workspace-module">
        <KnowledgePanel organizationId={organization.id} role={organization.role} />
      </div>

      {isManagerial && <LearningPathsPanel organizationId={organization.id} />}
      {isManagerial && <MembersStructurePanel organizationId={organization.id} />}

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
    </section>
  );
}

export function OrganizationsList({ revision, userId }: { revision: number; userId: string }) {
  const [organizations, setOrganizations] = useState<Organization[] | null>(null);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [revision]);

  return (
    <section className="organization-create" aria-labelledby="organizations-title">
      <div className="module-header">
        <span className="module-icon" aria-hidden="true">
          <Building2 size={18} />
        </span>
        <div>
          <h2 id="organizations-title">Suas empresas</h2>
          <p className="module-subtitle">Selecione uma empresa para acessar conhecimento, trilhas e entrevistas autorizadas.</p>
        </div>
      </div>

      {error ? (
        <p className="auth-error" role="alert">
          Não foi possível carregar suas empresas. Atualize a página para tentar novamente.
        </p>
      ) : organizations === null ? (
        <p>Carregando empresas…</p>
      ) : organizations.length === 0 ? (
        <p className="module-empty">Você ainda não participa de uma empresa.</p>
      ) : (
        <ul className="org-selector-grid">
          {organizations.map(organization => {
            const isSelected = organization.id === selectedId;
            return (
              <li key={organization.id} className={isSelected ? 'is-selected' : ''}>
                <div className="org-card-meta">
                  <strong>
                    {organization.name} ({organization.slug})
                  </strong>
                  <span className="status-pill">{roleLabels[organization.role] ?? organization.role}</span>
                </div>
                <button
                  className={`workspace-action-btn${isSelected ? ' is-active' : ''}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(organization.id)}
                >
                  Selecionar {organization.name}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {organizations
        ?.filter(organization => organization.id === selectedId)
        .map(organization => (
          <Workspace key={organization.id} organization={organization} userId={userId} />
        ))}
    </section>
  );
}

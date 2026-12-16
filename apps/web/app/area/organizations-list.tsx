'use client';

import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, MessagesSquare, NotebookPen, Search, Sparkles } from 'lucide-react';
import { CreateInvitation } from './invitation-form';
import { KnowledgePanel } from './knowledge-panel';
import { LearningPathsPanel } from './learning-paths-panel';
import { MembersStructurePanel } from './members-structure-panel';
import { AssistantPanel } from './assistant-panel';
import { ContinuityThread } from './continuity-thread';
import { PlatformPresentation } from './platform-presentation';

export interface Organization {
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
export const roleLabels: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  manager: 'Gerente',
  reviewer: 'Revisor',
  contributor: 'Colaborador',
  member: 'Membro',
  viewer: 'Visualizador',
};

export function isManagerialRole(role: string) {
  return role === 'owner' || role === 'admin';
}

export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase() ?? '')
      .join('') || 'KB'
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Boa noite';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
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
    <section className="kb-interview-detail" aria-label="Detalhes da entrevista">
      <h4>Respostas registradas</h4>
      {error && (
        <p className="kb-alert" role="alert">
          {error}
        </p>
      )}
      {answers === null ? (
        <p className="kb-muted">Carregando respostas…</p>
      ) : answers.length === 0 ? (
        <p className="kb-empty">Ainda não há respostas. Inicie a entrevista e registre o que só essa pessoa sabe.</p>
      ) : (
        <dl className="kb-answers">
          {answers.map(item => (
            <div key={item.id}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="kb-row">
        {interview.can_edit && interview.status === 'draft' && (
          <button className="kb-btn kb-btn-soft" type="button" disabled={busy} onClick={() => void post('status', { status: 'in_progress' })}>
            Iniciar entrevista
          </button>
        )}
        {interview.can_edit && (interview.status === 'draft' || interview.status === 'in_progress') && (
          <button className="kb-btn kb-btn-ghost is-danger" type="button" disabled={busy} onClick={() => void post('status', { status: 'cancelled' })}>
            Cancelar entrevista
          </button>
        )}
      </div>
      {interview.can_edit && interview.status === 'in_progress' && (
        <>
          <form className="kb-form" onSubmit={addAnswer}>
            <div className="kb-field">
              <label htmlFor="question">Pergunta</label>
              <input id="question" name="question" maxLength={2000} required placeholder="Ex.: O que fazer quando o fechamento atrasa?" />
            </div>
            <div className="kb-field">
              <label htmlFor="answer">Resposta</label>
              <textarea id="answer" name="answer" maxLength={20000} required />
            </div>
            <div className="kb-row">
              <button className="kb-btn kb-btn-primary" disabled={busy}>
                Salvar resposta
              </button>
            </div>
          </form>
          <button className="kb-btn kb-btn-soft" type="button" disabled={busy} onClick={() => void post('status', { status: 'completed' })}>
            Concluir entrevista
          </button>
        </>
      )}
    </section>
  );
}

function Workspace({ organization, userId, onCompose, section }: { organization: Organization; userId: string; onCompose: () => void; section: string }) {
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

  const managerial = isManagerialRole(organization.role);
  return (
    <>
      <section hidden={section !== 'inicio'} id="visao-geral" className="workspace-home" aria-labelledby="workspace-title">
        <PlatformPresentation organization={organization} onCompose={onCompose} />
      </section>

      <section hidden={section !== "conhecimento"} id="memoria" className="kb-section" aria-labelledby="knowledge-title">
        <KnowledgePanel organizationId={organization.id} role={organization.role} />
      </section>

      <section hidden={section !== "assistente"} id="assistente" className="kb-section" aria-labelledby="assistant-title">
        <AssistantPanel organizationId={organization.id} organizationName={organization.name} />
      </section>

      <section hidden={section !== "continuidade"} id="continuidade" className="kb-section" aria-labelledby="interviews-title">
        <header className="kb-section-head">
          <h2 id="interviews-title">Continuidade</h2>
          <p>Quando alguém sai de férias, muda de função ou deixa a empresa, uma entrevista guiada registra o que não pode se perder.</p>
        </header>

        <div className={`kb-split${managerial ? '' : ' is-single'}`}>
          <div className="kb-panel">
            <div className="kb-panel-head">
              <h3>Entrevistas de transferência</h3>
              <span className="kb-count">
                {interviews?.length ?? 0}
              </span>
            </div>

            {error ? (
              <p className="kb-alert" role="alert">
                Não foi possível carregar as entrevistas. Verifique seu acesso e atualize a página.
              </p>
            ) : interviews === null ? (
              <p className="kb-muted">Carregando entrevistas…</p>
            ) : interviews.length === 0 ? (
              <p className="kb-empty">Nenhuma entrevista disponível para você. Crie a sua abaixo antes de um afastamento.</p>
            ) : (
              <ul className="kb-rows">
                {interviews.map(interview => (
                  <li key={interview.id} className={`kb-row-item${selectedInterview === interview.id ? ' is-open' : ''}`}>
                    <span className={`kb-dot is-${interview.status}`} aria-hidden="true" />
                    <span className="kb-row-label">
                      {reasons[interview.reason] ?? 'Transferência'} — {statuses[interview.status] ?? 'Estado desconhecido'}
                    </span>
                    <button className="kb-btn kb-btn-soft kb-btn-sm" type="button" onClick={() => setSelectedInterview(interview.id)}>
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

            <form className="kb-inline-form" onSubmit={createInterview}>
              <div className="kb-field">
                <label htmlFor="transfer-reason">Motivo da transferência</label>
                <select id="transfer-reason" name="reason" defaultValue="vacation">
                  {Object.entries(reasons).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <button className="kb-btn kb-btn-primary" type="submit" disabled={busy}>
                {busy ? 'Criando…' : 'Criar minha entrevista'}
              </button>
            </form>
            {createError && (
              <p className="kb-alert" role="alert">
                {createError}
              </p>
            )}
            <p className="kb-hint">Não informe senhas nem dados pessoais desnecessários. Quem cria a entrevista também pode ler as respostas.</p>
          </div>


        </div>
      </section>
      {managerial && <section hidden={section !== "aprendizado"} className="kb-section"><LearningPathsPanel organizationId={organization.id} /></section>}
      {managerial && (
        <section hidden={section !== "administracao"} id="equipe" className="kb-section" aria-labelledby="team-title">
          <MembersStructurePanel organizationId={organization.id} aside={<CreateInvitation organizationId={organization.id} />} />
        </section>
      )}
    </>
  );
}

export function OrganizationsList({
  organizations,
  error,
  activeOrg,
  userId,
  onCompose,
  section,
}: {
  organizations: Organization[] | null;
  error: boolean;
  activeOrg: Organization | null;
  userId: string;
  onCompose: () => void;
  section: string;
}) {
  if (error) {
    return (
      <div className="kb-hero kb-hero-state">
        <h2 className="kb-hero-title">Suas empresas</h2>
        <p className="kb-alert" role="alert">
          Não foi possível carregar suas empresas. Atualize a página para tentar novamente.
        </p>
      </div>
    );
  }
  if (organizations === null) {
    return (
      <div className="kb-hero kb-hero-state" aria-busy="true">
        <span className="kb-skeleton kb-skeleton-sm" />
        <span className="kb-skeleton kb-skeleton-lg" />
        <p className="kb-muted">Carregando empresas…</p>
      </div>
    );
  }
  if (organizations.length === 0 || !activeOrg) {
    return (
      <>
      <PlatformPresentation organization={null} />
      <div className="kb-hero kb-hero-state">
        <p className="kb-hero-greeting">{greeting()}.</p>
        <h2 className="kb-hero-title">O que sua equipe sabe começa aqui.</h2>
        <p className="kb-empty">Você ainda não participa de uma empresa. Crie uma empresa abaixo para começar.</p>
        <ContinuityThread />
      </div>
      </>
    );
  }
  return <Workspace key={activeOrg.id} organization={activeOrg} userId={userId} onCompose={onCompose} section={section} />;
}

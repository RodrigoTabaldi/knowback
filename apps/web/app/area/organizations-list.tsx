'use client';

import { FormEvent, useEffect, useState } from 'react';
import { CreateInvitation } from './invitation-form';
import { KnowledgePanel } from './knowledge-panel';

interface Organization { id: string; name: string; slug: string; role: string }
interface Interview { id: string; reason: string; status: string; can_edit: boolean }
interface Answer { id: string; question: string; answer: string }

const reasons: Record<string, string> = { departure: 'Desligamento', role_change: 'Mudança de cargo', vacation: 'Férias', leave: 'Afastamento', transfer: 'Transferência', replacement: 'Substituição', project_end: 'Encerramento de projeto' };
const statuses: Record<string, string> = { draft: 'Rascunho', in_progress: 'Em andamento', completed: 'Concluída', cancelled: 'Cancelada' };

function InterviewDetails({ organizationId, interview, onChange }: { organizationId: string; interview: Interview; onChange: () => void }) {
  const [answers, setAnswers] = useState<Answer[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const base = `/api/organizations/${encodeURIComponent(organizationId)}/continuity-interviews/${encodeURIComponent(interview.id)}`;
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${base}/answers`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Request failed');
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(item => item && typeof item.id === 'string' && typeof item.question === 'string' && typeof item.answer === 'string')) throw new Error('Invalid response');
      setAnswers(data);
    }).catch(() => { if (!controller.signal.aborted) setError('Não foi possível carregar as respostas.'); });
    return () => controller.abort();
  }, [base, revision]);
  async function post(path: string, body: object) {
    setBusy(true); setError('');
    try {
      const response = await fetch(`${base}/${path}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error('Request failed');
      setRevision(value => value + 1); onChange();
      return true;
    } catch { setError('Não foi possível salvar. Verifique seu acesso e tente novamente.'); return false; }
    finally { setBusy(false); }
  }
  async function addAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    if (await post('answers', { question: data.get('question'), answer: data.get('answer') })) form.reset();
  }
  return <section aria-label="Detalhes da entrevista"><h3>Respostas</h3>
    {error && <p role="alert">{error}</p>}{answers === null ? <p>Carregando respostas…</p> : answers.length === 0 ? <p>Sem respostas registradas.</p> : <dl>{answers.map(item => <div key={item.id}><dt>{item.question}</dt><dd>{item.answer}</dd></div>)}</dl>}
    {interview.can_edit && interview.status === 'draft' && <button type="button" disabled={busy} onClick={() => void post('status', { status: 'in_progress' })}>Iniciar entrevista</button>}
    {interview.can_edit && interview.status === 'in_progress' && <><form className="auth-form" onSubmit={addAnswer}><label htmlFor="question">Pergunta</label><input id="question" name="question" maxLength={2000} required /><label htmlFor="answer">Resposta</label><textarea id="answer" name="answer" maxLength={20000} required /><button className="auth-submit" disabled={busy}>Salvar resposta</button></form><button type="button" disabled={busy} onClick={() => void post('status', { status: 'completed' })}>Concluir entrevista</button></>}
    {interview.can_edit && (interview.status === 'draft' || interview.status === 'in_progress') && <button type="button" disabled={busy} onClick={() => void post('status', { status: 'cancelled' })}>Cancelar entrevista</button>}
  </section>;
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
    fetch(`/api/organizations/${encodeURIComponent(organization.id)}/continuity-interviews`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(item => item && typeof item.id === 'string' && typeof item.reason === 'string' && typeof item.status === 'string' && typeof item.can_edit === 'boolean')) throw new Error('Invalid response');
        setInterviews(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [organization.id, revision]);
  async function createInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get('reason');
    setBusy(true); setCreateError('');
    try {
      const response = await fetch(`/api/organizations/${encodeURIComponent(organization.id)}/continuity-interviews`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subjectUserId: userId, reason }) });
      if (!response.ok) throw new Error('Request failed');
      setRevision(value => value + 1);
    } catch { setCreateError('Não foi possível criar a entrevista. Verifique seu acesso e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="workspace-title"><h2 id="workspace-title">Empresa selecionada: {organization.name}</h2>{['owner', 'admin'].includes(organization.role) && <CreateInvitation organizationId={organization.id} />}<KnowledgePanel organizationId={organization.id} role={organization.role} /><h3>Entrevistas de transferência</h3>
    {error ? <p role="alert">Não foi possível carregar as entrevistas. Verifique seu acesso e atualize a página.</p> : interviews === null ? <p>Carregando entrevistas…</p> : interviews.length === 0 ? <p>Nenhuma entrevista disponível para você.</p> : <ul>{interviews.map(interview => <li key={interview.id}>{reasons[interview.reason] ?? 'Transferência'} — {statuses[interview.status] ?? 'Estado desconhecido'} <button type="button" onClick={() => setSelectedInterview(interview.id)}>Abrir entrevista</button></li>)}</ul>}
    {!error && interviews?.filter(interview => interview.id === selectedInterview).map(interview => <InterviewDetails key={interview.id} organizationId={organization.id} interview={interview} onChange={() => setRevision(value => value + 1)} />)}
    <form className="auth-form" onSubmit={createInterview}><label htmlFor="transfer-reason">Motivo da transferência</label><select id="transfer-reason" name="reason" defaultValue="vacation">{Object.entries(reasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      {createError && <p role="alert">{createError}</p>}<button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Criando…' : 'Criar minha entrevista'}</button>
    </form><p>Não informe senhas nem dados pessoais desnecessários. O criador da entrevista também pode ler as respostas.</p>
  </section>;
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
        if (!Array.isArray(data) || !data.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.slug === 'string' && typeof item.role === 'string')) throw new Error('Invalid response');
        setOrganizations(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [revision]);
  return <section className="organization-create" aria-labelledby="organizations-title"><h2 id="organizations-title">Suas empresas</h2>
    {error ? <p role="alert">Não foi possível carregar suas empresas. Atualize a página para tentar novamente.</p> : organizations === null ? <p>Carregando empresas…</p> : organizations.length === 0 ? <p>Você ainda não participa de uma empresa.</p> : <ul>{organizations.map(organization => <li key={organization.id}>{organization.name} ({organization.slug}) <button type="button" onClick={() => setSelectedId(organization.id)}>Selecionar {organization.name}</button></li>)}</ul>}
    {organizations?.filter(organization => organization.id === selectedId).map(organization => <Workspace key={organization.id} organization={organization} userId={userId} />)}
  </section>;
}

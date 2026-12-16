'use client';

import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';


interface Structure {
  departments: { id: string; name: string }[];
  jobTitles: { id: string; name: string; description: string }[];
}

interface Member {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  departmentIds: string[];
  jobTitleIds: string[];
}

const roles = [
  ['owner', 'Proprietário'],
  ['admin', 'Administrador'],
  ['manager', 'Gerente'],
  ['reviewer', 'Revisor'],
  ['contributor', 'Colaborador'],
  ['member', 'Membro'],
  ['viewer', 'Visualizador'],
] as const;

export function MembersStructurePanel({ organizationId, aside }: { organizationId: string; aside?: ReactNode }) {
  const [structure, setStructure] = useState<Structure | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const [structRes, membersRes] = await Promise.all([
        fetch(`/api/organizations/${encodeURIComponent(organizationId)}/structure`, { credentials: 'same-origin', cache: 'no-store', signal }),
        fetch(`/api/organizations/${encodeURIComponent(organizationId)}/members`, { credentials: 'same-origin', cache: 'no-store', signal }),
      ]);
      if (structRes.ok) {
        const s: unknown = await structRes.json();
        if (!s || typeof s !== 'object' || !('departments' in s) || !('jobTitles' in s) || !Array.isArray(s.departments) || !Array.isArray(s.jobTitles) || ![...s.departments, ...s.jobTitles].every(item => item && typeof item.id === 'string' && typeof item.name === 'string')) throw new Error('Invalid structure');
        setStructure(s as Structure);
      } else throw new Error('Structure unavailable');
      if (membersRes.ok) {
        const m = (await membersRes.json()) as Member[];
        setMembers(m);
      } else {
        setError('Não foi possível carregar as pessoas da empresa.');
      }
    } catch {
      if (!signal?.aborted) setError('Não foi possível carregar estrutura e membros.');
    }
  }, [organizationId]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function createJobTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const description = String(data.get('description') ?? '').trim();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/job-titles`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      if (!res.ok) {
        setError(res.status === 409 ? 'Já existe um cargo com esse nome.' : 'Não foi possível criar o cargo.');
        return;
      }
      form.reset();
      await load();
    } catch {
      setError('Não foi possível criar o cargo.');
    } finally {
      setBusy(false);
    }
  }

  async function updateRole(userId: string, role: string, status: string) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}/role`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, status }),
      });
      if (!res.ok) {
        setError('Não foi possível atualizar o papel do membro.');
        return;
      }
      await load();
    } catch {
      setError('Não foi possível atualizar o papel do membro.');
    } finally {
      setBusy(false);
    }
  }

  async function assignContext(event: FormEvent<HTMLFormElement>, userId: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const departmentIds = form.getAll('departmentId').map(String);
    const jobTitleIds = form.getAll('jobTitleId').map(String);
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}/context`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentIds,
          jobTitleIds,
        }),
      });
      if (!res.ok) {
        setError('Não foi possível vincular departamento e cargo.');
        return;
      }
      await load();
    } catch {
      setError('Não foi possível vincular departamento e cargo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="kb-section-head">
        <h2 id="team-title">Equipe</h2>
        <p>Papéis de acesso, cargos e departamentos. O cargo descreve a função; o papel define o que cada pessoa pode fazer.</p>
      </header>

      {error && <p className="kb-alert" role="alert">{error}</p>}

      <div className="kb-split kb-split-wide">
        <div className="kb-panel kb-panel-flush">
          <div className="kb-panel-head kb-panel-head-pad">
            <h3>Pessoas</h3>
            <span className="kb-count">{members?.length ?? 0}</span>
          </div>
          {members === null && error ? null : members === null ? (
            <p className="kb-muted kb-pad">Carregando pessoas…</p>
          ) : members.length === 0 ? (
            <p className="kb-empty kb-pad">Nenhuma pessoa encontrada. Gere um código de convite para trazer a equipe.</p>
          ) : (
            <ul className="kb-people">
              {members.map(member => (
                <li key={member.userId} className="kb-person">
                  <div className="kb-person-id">
                    <span className="kb-avatar" aria-hidden="true">
                      {member.fullName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map(part => part[0]?.toUpperCase() ?? '')
                        .join('')}
                    </span>
                    <span>
                      <strong>{member.fullName}</strong>
                      <small>{member.email}</small>
                    </span>
                  </div>
                  <div className="kb-person-controls">
                    <select
                      aria-label={`Papel de ${member.fullName}`}
                      value={member.role}
                      disabled={busy}
                      onChange={e => void updateRole(member.userId, e.target.value, member.status)}
                    >
                      {roles.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                    <select
                      aria-label={`Status de ${member.fullName}`}
                      value={member.status}
                      disabled={busy}
                      onChange={e => void updateRole(member.userId, member.role, e.target.value)}
                    >
                      <option value="active">Ativo</option>
                      <option value="suspended">Suspenso</option>
                    </select>
                  </div>
                  {structure && (
                    <form className="kb-person-context" onSubmit={e => void assignContext(e, member.userId)}>
                      <fieldset className="workspace-context-options"><legend>Departamentos</legend>{structure.departments.map(d => <label key={d.id}><input type="checkbox" name="departmentId" value={d.id} defaultChecked={member.departmentIds.includes(d.id)} /> {d.name}</label>)}</fieldset>
                      <fieldset className="workspace-context-options"><legend>Cargos</legend>{structure.jobTitles.length === 0 ? <span className="kb-muted">Nenhum cargo cadastrado.</span> : structure.jobTitles.map(jt => <label key={jt.id}><input type="checkbox" name="jobTitleId" value={jt.id} defaultChecked={member.jobTitleIds.includes(jt.id)} /> {jt.name}</label>)}</fieldset>
                      <button className="kb-btn kb-btn-soft kb-btn-sm" type="submit" disabled={busy}>
                        Vincular contexto
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="kb-stack">
          <div className="kb-panel">
            <div className="kb-panel-head">
              <h3>Cargos</h3>
              {structure && (
                <span className="kb-muted kb-small">
                  {structure.departments.length} departamentos, {structure.jobTitles.length} cargos
                </span>
              )}
            </div>
            {structure && structure.jobTitles.length > 0 && (
              <div className="kb-tags">
                {structure.jobTitles.map(jt => (
                  <span key={jt.id} className="kb-tag">{jt.name}</span>
                ))}
              </div>
            )}
            <form className="kb-form" onSubmit={createJobTitle}>
              <div className="kb-field">
                <label htmlFor="job-title-name">Novo cargo</label>
                <input id="job-title-name" name="name" type="text" maxLength={120} required placeholder="Ex.: Analista de Suporte N2" />
              </div>
              <div className="kb-field">
                <label htmlFor="job-title-desc">Descrição (opcional)</label>
                <input id="job-title-desc" name="description" type="text" maxLength={500} />
              </div>
              <button className="kb-btn kb-btn-primary kb-btn-block" type="submit" disabled={busy}>
                {busy ? 'Salvando…' : 'Cadastrar cargo'}
              </button>
            </form>
          </div>
          {aside}
        </div>
      </div>
    </>
  );
}

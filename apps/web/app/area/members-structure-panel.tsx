'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';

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

export function MembersStructurePanel({ organizationId }: { organizationId: string }) {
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
        const s = (await structRes.json()) as Structure;
        setStructure(s);
      }
      if (membersRes.ok) {
        const m = (await membersRes.json()) as Member[];
        setMembers(m);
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
    const departmentId = String(form.get('departmentId') ?? '').trim();
    const jobTitleId = String(form.get('jobTitleId') ?? '').trim();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/members/${encodeURIComponent(userId)}/context`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentIds: departmentId ? [departmentId] : [],
          jobTitleIds: jobTitleId ? [jobTitleId] : [],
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
    <section className="workspace-module" id="modulo-equipe" aria-labelledby="team-title">
      <div className="module-header">
        <span className="module-icon" aria-hidden="true">
          <Users size={18} />
        </span>
        <div>
          <h3 id="team-title">Equipe, departamentos e cargos</h3>
          <p className="module-subtitle">Gerencie papéis de acesso, cargos profissionais e vínculos departamentais.</p>
        </div>
      </div>

      {error && <p className="auth-error" role="alert">{error}</p>}

      {structure && (
        <div className="structure-summary">
          <p className="field-help">
            <strong>{structure.departments.length}</strong> departamentos · <strong>{structure.jobTitles.length}</strong> cargos cadastrados
          </p>
          {structure.jobTitles.length > 0 && (
            <div className="hierarchy-steps">
              {structure.jobTitles.map(jt => (
                <span key={jt.id} className="status-pill">{jt.name}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <form className="auth-form" onSubmit={createJobTitle}>
        <label htmlFor="job-title-name">Novo cargo</label>
        <input id="job-title-name" name="name" type="text" maxLength={120} required placeholder="Ex.: Analista de Suporte N2" />
        <label htmlFor="job-title-desc">Descrição (opcional)</label>
        <input id="job-title-desc" name="description" type="text" maxLength={500} />
        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Salvando…' : 'Cadastrar cargo'}
        </button>
      </form>

      {members && members.length > 0 && (
        <ul className="workspace-list">
          {members.map(member => (
            <li key={member.userId} className="member-row">
              <div>
                <strong>{member.fullName}</strong> <span className="field-help">({member.email})</span>
              </div>
              <div className="member-controls">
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
                <form className="member-context-form" onSubmit={e => void assignContext(e, member.userId)}>
                  <select aria-label={`Departamento de ${member.fullName}`} name="departmentId" defaultValue={member.departmentIds[0] ?? ''}>
                    <option value="">Sem departamento</option>
                    {structure.departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <select aria-label={`Cargo de ${member.fullName}`} name="jobTitleId" defaultValue={member.jobTitleIds[0] ?? ''}>
                    <option value="">Sem cargo</option>
                    {structure.jobTitles.map(jt => (
                      <option key={jt.id} value={jt.id}>{jt.name}</option>
                    ))}
                  </select>
                  <button className="workspace-action-btn" type="submit" disabled={busy}>
                    Vincular contexto
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

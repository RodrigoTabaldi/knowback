'use client';

import { FormEvent, useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface LearningPath {
  id: string;
  title: string;
  status: string;
}

const pathStatuses: Record<string, string> = {
  draft: 'Rascunho',
  published: 'Publicada',
  archived: 'Arquivada',
};

export function LearningPathsPanel({ organizationId }: { organizationId: string }) {
  const [paths, setPaths] = useState<LearningPath[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    fetch(`/api/organizations/${encodeURIComponent(organizationId)}/learning-paths`, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.status === 'string')
        ) {
          throw new Error('Invalid response');
        }
        setPaths(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Não foi possível carregar as trilhas de aprendizagem.');
      });
    return () => controller.abort();
  }, [organizationId, revision]);

  async function createPath(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') ?? '').trim();
    const departmentId = String(data.get('departmentId') ?? '').trim() || null;
    const jobTitleId = String(data.get('jobTitleId') ?? '').trim() || null;

    if (!departmentId && !jobTitleId) {
      setError('Informe o identificador de um departamento ou cargo da empresa.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/learning-paths`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, departmentId, jobTitleId }),
      });
      if (!response.ok) {
        setError(
          response.status === 400
            ? 'Verifique o título e o UUID de departamento ou cargo.'
            : 'Não foi possível criar a trilha. Verifique seu acesso.',
        );
        return;
      }
      form.reset();
      setRevision(value => value + 1);
    } catch {
      setError('Não foi possível criar a trilha. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workspace-module" id="modulo-trilhas" aria-labelledby="learning-title">
      <div className="module-header">
        <span className="module-icon" aria-hidden="true">
          <GraduationCap size={18} />
        </span>
        <div>
          <h3 id="learning-title">Trilhas de aprendizagem</h3>
          <p className="module-subtitle">Estruture o onboarding por departamento ou cargo autorizado.</p>
        </div>
      </div>

      {error && <p className="auth-error" role="alert">{error}</p>}

      {paths === null ? (
        <p>Carregando trilhas…</p>
      ) : paths.length === 0 ? (
        <p className="module-empty">Nenhuma trilha cadastrada nesta empresa.</p>
      ) : (
        <ul className="workspace-list">
          {paths.map(path => (
            <li key={path.id}>
              <span>{path.title}</span>
              <span className="status-pill">{pathStatuses[path.status] ?? path.status}</span>
            </li>
          ))}
        </ul>
      )}

      <form className="auth-form" onSubmit={createPath}>
        <label htmlFor="learning-title-input">Título da trilha</label>
        <input id="learning-title-input" name="title" type="text" maxLength={200} required placeholder="Ex.: Onboarding de Suporte" />

        <label htmlFor="learning-dept-id">ID do departamento (opcional se informar cargo)</label>
        <input id="learning-dept-id" name="departmentId" type="text" maxLength={36} placeholder="UUID do departamento" />

        <label htmlFor="learning-job-id">ID do cargo (opcional se informar departamento)</label>
        <input id="learning-job-id" name="jobTitleId" type="text" maxLength={36} placeholder="UUID do cargo" />

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Criando trilha…' : 'Criar trilha'}
        </button>
      </form>
    </section>
  );
}

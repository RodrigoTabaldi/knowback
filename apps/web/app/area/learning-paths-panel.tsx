'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useStructure } from './use-structure';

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
  const { structure, error: structureError } = useStructure(organizationId);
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
      setError('Selecione um departamento ou cargo da empresa.');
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
            ? 'Verifique o título e o departamento ou cargo selecionado.'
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
    <div className="kb-panel" id="modulo-trilhas" aria-labelledby="learning-title">
      <div className="kb-panel-head">
        <h3 id="learning-title">Trilhas de aprendizagem</h3>
        <span className="kb-count">{paths?.length ?? 0}</span>
      </div>
      <p className="kb-muted kb-small">Estruture o onboarding por departamento ou cargo autorizado.</p>

      {error && <p className="kb-alert" role="alert">{error}</p>}

      {paths === null ? (
        <p className="kb-muted">Carregando trilhas…</p>
      ) : paths.length === 0 ? (
        <p className="kb-empty">Nenhuma trilha cadastrada nesta empresa.</p>
      ) : (
        <ul className="kb-rows">
          {paths.map(path => (
            <li key={path.id} className="kb-row-item">
              <span className={`kb-dot is-${path.status}`} aria-hidden="true" />
              <span className="kb-row-label">{path.title}</span>
              <span className={`kb-status is-${path.status}`}>{pathStatuses[path.status] ?? path.status}</span>
            </li>
          ))}
        </ul>
      )}

      <form className="kb-form" onSubmit={createPath}>
        <div className="kb-field">
          <label htmlFor="learning-title-input">Título da trilha</label>
          <input id="learning-title-input" name="title" type="text" maxLength={200} required placeholder="Ex.: Onboarding de Suporte" />
        </div>

        <div className="kb-field">
          <label htmlFor="learning-dept-id">Departamento</label>
          <select id="learning-dept-id" name="departmentId" disabled={!structure} defaultValue=""><option value="">Nenhum departamento</option>{structure?.departments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </div>

        <div className="kb-field">
          <label htmlFor="learning-job-id">Cargo</label>
          <select id="learning-job-id" name="jobTitleId" disabled={!structure} defaultValue=""><option value="">Nenhum cargo</option>{structure?.jobTitles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </div>
        <p className="kb-hint">Selecione pelo menos um departamento ou cargo.</p>
        {structureError && <p className="kb-alert" role="alert">Não foi possível carregar departamentos e cargos. Recarregue a página para tentar novamente.</p>}
        <button className="kb-btn kb-btn-primary kb-btn-block" type="submit" disabled={busy || !structure}>
          {busy ? 'Criando trilha…' : 'Criar trilha'}
        </button>
      </form>
    </div>
  );
}

'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useStructure } from './use-structure';

interface Entry {
  id: string;
  title: string;
  body: string;
  status: string;
  version?: number;
  visibility?: string;
  department_id?: string | null;
  job_title_id?: string | null;
  created_at?: string;
  can_submit: boolean;
  can_review: boolean;
  can_publish: boolean;
  can_edit?: boolean;
}

const labels: Record<string, string> = {
  draft: 'Rascunho',
  pending_review: 'Em revisão',
  approved: 'Aprovado',
  published: 'Publicado',
};

const visibilityLabels: Record<string, string> = {
  organization: 'Empresa',
  department: 'Departamento',
  job_title: 'Cargo',
  private: 'Privado',
};

export function KnowledgePanel({ organizationId, role }: { organizationId: string; role: string }) {
  const { structure, error: structureError } = useStructure(organizationId);
  const [visibility, setVisibility] = useState('organization');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [page, setPage] = useState(0);
  const [cursorStack, setCursorStack] = useState<(string | undefined)[]>([undefined]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const base = `/api/organizations/${encodeURIComponent(organizationId)}/knowledge`;

  const load = useCallback(
    async (term: string, pageNumber: number, cursor?: string, signal?: AbortSignal) => {
      try {
        const cursorParam = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
        const response = await fetch(`${base}?q=${encodeURIComponent(term)}&page=${pageNumber}${cursorParam}`, {
          credentials: 'same-origin',
          cache: 'no-store',
          signal,
        });
        if (!response.ok) throw new Error('Request failed');
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(
            item =>
              item &&
              typeof item.id === 'string' &&
              typeof item.title === 'string' &&
              typeof item.body === 'string' &&
              typeof item.status === 'string' &&
              typeof item.can_submit === 'boolean' &&
              typeof item.can_review === 'boolean' &&
              typeof item.can_publish === 'boolean',
          )
        ) {
          throw new Error('Invalid response');
        }
        setEntries(data);
        setActiveQuery(term);
        setPage(pageNumber);
        setError('');
      } catch {
        if (!signal?.aborted) {
          setEntries([]);
          setError('Não foi possível carregar os conhecimentos.');
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [base],
  );

  useEffect(() => {
    const controller = new AbortController();
    setCursorStack([undefined]);
    void load('', 0, undefined, controller.signal);
    return () => controller.abort();
  }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const visibility = String(data.get('visibility') ?? 'organization');
    const departmentId = String(data.get('departmentId') ?? '').trim() || null;
    const jobTitleId = String(data.get('jobTitleId') ?? '').trim() || null;
    setBusy(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        title: data.get('title'),
        body: data.get('body'),
      };
      if (visibility !== 'organization' || departmentId || jobTitleId) {
        payload.visibility = visibility;
        if (departmentId) payload.departmentId = departmentId;
        if (jobTitleId) payload.jobTitleId = jobTitleId;
      }
      const response = await fetch(base, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Request failed');
      form.reset();
      setVisibility('organization');
      setQuery('');
      setCursorStack([undefined]);
      await load('', 0);
    } catch {
      setError('Não foi possível criar o conhecimento.');
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${base}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: data.get('title'),
          body: data.get('body'),
          visibility: data.get('visibility') ?? 'organization',
          departmentId: data.get('departmentId') || null,
          jobTitleId: data.get('jobTitleId') || null,
        }),
      });
      if (!response.ok) throw new Error('Request failed');
      setEditingId(null);
      await load(activeQuery, page, cursorStack[page]);
    } catch {
      setError('Não foi possível editar o conhecimento.');
    } finally {
      setBusy(false);
    }
  }

  async function transition(id: string, status: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${base}/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('Request failed');
      await load(activeQuery, page, cursorStack[page]);
    } catch {
      setError('Não foi possível atualizar o conhecimento.');
    } finally {
      setBusy(false);
    }
  }

  function nextPage() {
    const last = entries[entries.length - 1];
    const nextCursor = last?.created_at ? `${last.created_at}|${last.id}` : undefined;
    const nextStack = [...cursorStack.slice(0, page + 1), nextCursor];
    setCursorStack(nextStack);
    void load(activeQuery, page + 1, nextCursor);
  }

  function prevPage() {
    const targetPage = page - 1;
    void load(activeQuery, targetPage, cursorStack[targetPage]);
  }

  const canCreate = ['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member'].includes(role);

  return (
    <>
      <header className="kb-section-head">
        <h2 id="knowledge-title">Memória</h2>
        <p>Procedimentos, soluções e experiências da equipe. Tudo começa como rascunho e só é publicado depois de revisado por uma pessoa.</p>
      </header>

      <div className={`kb-split kb-split-wide${canCreate ? '' : ' is-single'}`}>
      <div className="kb-panel kb-panel-flush">
      <form
        className="kb-search"
        onSubmit={event => {
          event.preventDefault();
          setCursorStack([undefined]);
          void load(query, 0);
        }}
      >
        <Search className="kb-search-icon" size={16} aria-hidden="true" />
        <label htmlFor="knowledge-search" className="sr-only">Pesquisar conteúdo publicado</label>
        <input
          id="knowledge-search"
          placeholder="Pesquisar conteúdo publicado…"
          value={query}
          onChange={event => setQuery(event.target.value)}
          maxLength={200}
        />
        <button className="kb-btn kb-btn-primary kb-btn-sm" type="submit">
          Pesquisar
        </button>
      </form>

      {error && (
        <p className="kb-alert" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="kb-skeleton-list" aria-busy="true">
          <span className="kb-skeleton kb-skeleton-card" />
          <span className="kb-skeleton kb-skeleton-card" />
          <p className="sr-only">Carregando conhecimentos…</p>
        </div>
      ) : entries.length === 0 ? (
        <p className="kb-empty">
          {activeQuery ? `Nada publicado corresponde a “${activeQuery}”. Tente outras palavras.` : 'Nenhum conhecimento encontrado. Registre o primeiro procedimento ao lado.'}
        </p>
      ) : (
        <ul className="kb-records">
          {entries.map(entry => (
            <li key={entry.id} className={`kb-record is-${entry.status}`}>
              <div className="kb-record-meta">
                <span className={`kb-status is-${entry.status}`}>{labels[entry.status] ?? entry.status}</span>
                {entry.version !== undefined && <span className="kb-version">v{entry.version}</span>}
                {entry.visibility && <span className="kb-tag">{visibilityLabels[entry.visibility] ?? entry.visibility}</span>}
              </div>
              <h3 className="kb-record-title">{entry.title}</h3>
              <p className="kb-record-body">{entry.body}</p>

              <div className="kb-row kb-record-actions">
                {entry.can_submit && (
                  <button className="kb-btn kb-btn-soft kb-btn-sm" type="button" disabled={busy} onClick={() => void transition(entry.id, 'pending_review')}>
                    Enviar para revisão
                  </button>
                )}
                {entry.can_review && (
                  <button className="kb-btn kb-btn-soft kb-btn-sm" type="button" disabled={busy} onClick={() => void transition(entry.id, 'approved')}>
                    Aprovar
                  </button>
                )}
                {entry.can_publish && (
                  <button className="kb-btn kb-btn-primary kb-btn-sm" type="button" disabled={busy} onClick={() => void transition(entry.id, 'published')}>
                    Publicar
                  </button>
                )}
                {entry.can_edit && (
                  <button
                    className="kb-btn kb-btn-ghost kb-btn-sm"
                    type="button"
                    disabled={busy}
                    onClick={() => setEditingId(editingId === entry.id ? null : entry.id)}
                  >
                    {editingId === entry.id ? 'Cancelar edição' : 'Editar'}
                  </button>
                )}
              </div>

              {editingId === entry.id && (
                <form className="kb-form kb-record-edit" onSubmit={e => void saveEdit(e, entry.id)}>
                  <div className="kb-field">
                    <label htmlFor={`edit-title-${entry.id}`}>Novo título</label>
                    <input id={`edit-title-${entry.id}`} name="title" defaultValue={entry.title} required maxLength={200} />
                  </div>
                  <div className="kb-field">
                    <label htmlFor={`edit-body-${entry.id}`}>Novo conteúdo</label>
                    <textarea id={`edit-body-${entry.id}`} name="body" defaultValue={entry.body} required maxLength={20000} />
                  </div>
                  <input type="hidden" name="visibility" value={entry.visibility ?? 'organization'} />
                  {entry.department_id && <input type="hidden" name="departmentId" value={entry.department_id} />}
                  {entry.job_title_id && <input type="hidden" name="jobTitleId" value={entry.job_title_id} />}
                  <div className="kb-row">
                    <button className="kb-btn kb-btn-primary" type="submit" disabled={busy}>
                      Salvar edição
                    </button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {(page > 0 || (entries.length === 50 && page < 10000)) && (
        <div className="kb-row kb-pager">
          {page > 0 && (
            <button className="kb-btn kb-btn-ghost kb-btn-sm" type="button" disabled={busy} onClick={prevPage}>
              Página anterior
            </button>
          )}
          {entries.length === 50 && page < 10000 && (
            <button className="kb-btn kb-btn-ghost kb-btn-sm" type="button" disabled={busy} onClick={nextPage}>
              Próxima página
            </button>
          )}
        </div>
      )}
      </div>

      {canCreate && (
        <form className="kb-panel kb-composer kb-form" onSubmit={create}>
          <div className="kb-panel-head">
            <h3>Novo rascunho</h3>
          </div>
          <div className="kb-field">
            <label htmlFor="knowledge-entry-title">Título</label>
            <input id="knowledge-entry-title" name="title" required maxLength={200} placeholder="Ex.: Reprocessar lotes travados no ERP" />
          </div>
          <div className="kb-field">
            <label htmlFor="knowledge-body">Conteúdo</label>
            <textarea id="knowledge-body" name="body" required maxLength={20000} placeholder="O que aconteceu, o que você fez e como confirmar que funcionou." />
          </div>
          <div className="kb-field">
            <label htmlFor="knowledge-visibility">Visibilidade</label>
            <select id="knowledge-visibility" name="visibility" value={visibility} onChange={event => setVisibility(event.target.value)}>
              <option value="organization">Empresa inteira</option>
              <option value="private">Privado (apenas autor)</option>
              <option value="department">Departamento específico</option>
              <option value="job_title">Cargo específico</option>
            </select>
          </div>
          {structureError && <p className="kb-alert" role="alert">Não foi possível carregar departamentos e cargos. Tente novamente ao recarregar a página.</p>}
          {visibility === 'department' && <div className="kb-field"><label htmlFor="knowledge-department">Departamento</label><select id="knowledge-department" name="departmentId" required defaultValue="" disabled={!structure}><option value="">Selecione um departamento</option>{structure?.departments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>}
          {visibility === 'job_title' && <div className="kb-field"><label htmlFor="knowledge-job-title">Cargo</label><select id="knowledge-job-title" name="jobTitleId" required defaultValue="" disabled={!structure}><option value="">Selecione um cargo</option>{structure?.jobTitles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>}
          <button className="kb-btn kb-btn-primary kb-btn-block" disabled={busy || (visibility !== 'organization' && visibility !== 'private' && !structure)}>
            Salvar rascunho
          </button>
          <p className="kb-hint">Não inclua senhas nem dados pessoais desnecessários.</p>
        </form>
      )}
      </div>
    </>
  );
}

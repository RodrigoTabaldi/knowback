'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface Entry {
  id: string;
  title: string;
  body: string;
  status: string;
  version?: number;
  visibility?: string;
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

  return (
    <section className="organization-create" aria-labelledby="knowledge-title">
      <div className="module-header">
        <span className="module-icon" aria-hidden="true">
          <BookOpen size={18} />
        </span>
        <div>
          <h2 id="knowledge-title">Conhecimento</h2>
          <p className="module-subtitle">Registre procedimentos, revise versões e pesquise conteúdo aprovado.</p>
        </div>
      </div>

      <form
        className="knowledge-search-row"
        onSubmit={event => {
          event.preventDefault();
          setCursorStack([undefined]);
          void load(query, 0);
        }}
      >
        <div className="knowledge-search-field">
          <label htmlFor="knowledge-search" className="sr-only">Pesquisar conteúdo publicado</label>
          <input
            id="knowledge-search"
            placeholder="Pesquisar conteúdo publicado…"
            value={query}
            onChange={event => setQuery(event.target.value)}
            maxLength={200}
          />
        </div>
        <button className="workspace-primary-cta" type="submit">
          Pesquisar
        </button>
      </form>

      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p>Carregando conhecimentos…</p>
      ) : entries.length === 0 ? (
        <p className="module-empty">Nenhum conhecimento encontrado.</p>
      ) : (
        <ul className="workspace-list">
          {entries.map(entry => (
            <li key={entry.id} className="memory-entry-card">
              <div className="memory-entry-meta">
                <span className="memory-record-kicker">REGISTRO</span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span className="status-pill">{labels[entry.status] ?? entry.status}</span>
                  {entry.version !== undefined && <span className="status-pill">v{entry.version}</span>}
                  {entry.visibility && <span className="status-pill">{visibilityLabels[entry.visibility] ?? entry.visibility}</span>}
                </div>
              </div>
              <h3 className="memory-entry-title">{entry.title}</h3>
              <p className="memory-entry-body">{entry.body}</p>

              <div className="interview-actions">
                {entry.can_submit && (
                  <button className="workspace-action-btn" type="button" disabled={busy} onClick={() => void transition(entry.id, 'pending_review')}>
                    Enviar para revisão
                  </button>
                )}
                {entry.can_review && (
                  <button className="workspace-action-btn" type="button" disabled={busy} onClick={() => void transition(entry.id, 'approved')}>
                    Aprovar
                  </button>
                )}
                {entry.can_publish && (
                  <button className="workspace-action-btn" type="button" disabled={busy} onClick={() => void transition(entry.id, 'published')}>
                    Publicar
                  </button>
                )}
                {entry.can_edit && (
                  <button
                    className="workspace-ghost-btn"
                    type="button"
                    disabled={busy}
                    onClick={() => setEditingId(editingId === entry.id ? null : entry.id)}
                  >
                    {editingId === entry.id ? 'Cancelar edição' : 'Editar'}
                  </button>
                )}
              </div>

              {editingId === entry.id && (
                <form className="auth-form" onSubmit={e => void saveEdit(e, entry.id)}>
                  <label htmlFor={`edit-title-${entry.id}`}>Novo título</label>
                  <input id={`edit-title-${entry.id}`} name="title" defaultValue={entry.title} required maxLength={200} />
                  <label htmlFor={`edit-body-${entry.id}`}>Novo conteúdo</label>
                  <textarea id={`edit-body-${entry.id}`} name="body" defaultValue={entry.body} required maxLength={20000} />
                  <input type="hidden" name="visibility" value={entry.visibility ?? 'organization'} />
                  <button className="auth-submit" type="submit" disabled={busy}>
                    Salvar edição
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="interview-actions">
        {page > 0 && (
          <button className="workspace-ghost-btn" type="button" disabled={busy} onClick={prevPage}>
            Página anterior
          </button>
        )}
        {entries.length === 50 && page < 10000 && (
          <button className="workspace-ghost-btn" type="button" disabled={busy} onClick={nextPage}>
            Próxima página
          </button>
        )}
      </div>

      {['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member'].includes(role) && (
        <form className="auth-form" onSubmit={create}>
          <h3>Novo rascunho</h3>
          <label htmlFor="knowledge-entry-title">Título</label>
          <input id="knowledge-entry-title" name="title" required maxLength={200} />
          <label htmlFor="knowledge-body">Conteúdo</label>
          <textarea id="knowledge-body" name="body" required maxLength={20000} />
          <label htmlFor="knowledge-visibility">Visibilidade</label>
          <select id="knowledge-visibility" name="visibility" defaultValue="organization">
            <option value="organization">Empresa inteira</option>
            <option value="private">Privado (apenas autor)</option>
            <option value="department">Departamento específico</option>
            <option value="job_title">Cargo específico</option>
          </select>
          <button className="auth-submit" disabled={busy}>
            Salvar rascunho
          </button>
        </form>
      )}
    </section>
  );
}

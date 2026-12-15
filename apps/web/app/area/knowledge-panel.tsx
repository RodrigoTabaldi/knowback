'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';

interface Entry { id: string; title: string; body: string; status: string; can_submit: boolean; can_review: boolean; can_publish: boolean }
const labels: Record<string, string> = { draft: 'Rascunho', pending_review: 'Em revisão', approved: 'Aprovado', published: 'Publicado' };

export function KnowledgePanel({ organizationId, role }: { organizationId: string; role: string }) {
  const [entries, setEntries] = useState<Entry[]>([]), [query, setQuery] = useState(''), [activeQuery, setActiveQuery] = useState(''), [page, setPage] = useState(0), [error, setError] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const base = `/api/organizations/${encodeURIComponent(organizationId)}/knowledge`;
  const load = useCallback(async (term: string, pageNumber: number, signal?: AbortSignal) => {
    try {
      const response = await fetch(`${base}?q=${encodeURIComponent(term)}&page=${pageNumber}`, { credentials: 'same-origin', cache: 'no-store', signal });
      if (!response.ok) throw new Error('Request failed');
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.body === 'string' && typeof item.status === 'string' && typeof item.can_submit === 'boolean' && typeof item.can_review === 'boolean' && typeof item.can_publish === 'boolean')) throw new Error('Invalid response');
      setEntries(data); setActiveQuery(term); setPage(pageNumber); setError('');
    } catch { if (!signal?.aborted) { setEntries([]); setError('Não foi possível carregar os conhecimentos.'); } }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [base]);
  useEffect(() => { const controller = new AbortController(); void load('', 0, controller.signal); return () => controller.abort(); }, [load]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget, data = new FormData(form); setBusy(true); setError('');
    try {
      const response = await fetch(base, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: data.get('title'), body: data.get('body') }) });
      if (!response.ok) throw new Error('Request failed');
      form.reset(); setQuery(''); await load('', 0);
    } catch { setError('Não foi possível criar o conhecimento.'); } finally { setBusy(false); }
  }
  async function transition(id: string, status: string) {
    setBusy(true); setError('');
    try {
      const response = await fetch(`${base}/${encodeURIComponent(id)}/status`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error('Request failed');
      await load(activeQuery, page);
    } catch { setError('Não foi possível atualizar o conhecimento.'); } finally { setBusy(false); }
  }
  return <section className="organization-create" aria-labelledby="knowledge-title"><h2 id="knowledge-title">Conhecimento</h2>
    <form className="auth-form" onSubmit={event => { event.preventDefault(); void load(query, 0); }}><label htmlFor="knowledge-search">Pesquisar conteúdo publicado</label><input id="knowledge-search" value={query} onChange={event => setQuery(event.target.value)} maxLength={200} /><button className="auth-submit" type="submit">Pesquisar</button></form>
    {error && <p role="alert">{error}</p>}{loading ? <p>Carregando conhecimentos…</p> : entries.length === 0 ? <p>Nenhum conhecimento encontrado.</p> : <ul>{entries.map(entry => <li key={entry.id}><h3>{entry.title}</h3><p>{labels[entry.status] ?? entry.status}</p><p style={{ whiteSpace: 'pre-wrap' }}>{entry.body}</p>{entry.can_submit && <button type="button" disabled={busy} onClick={() => void transition(entry.id, 'pending_review')}>Enviar para revisão</button>}{entry.can_review && <button type="button" disabled={busy} onClick={() => void transition(entry.id, 'approved')}>Aprovar</button>}{entry.can_publish && <button type="button" disabled={busy} onClick={() => void transition(entry.id, 'published')}>Publicar</button>}</li>)}</ul>}
    {page > 0 && <button type="button" disabled={busy} onClick={() => void load(activeQuery, page - 1)}>Página anterior</button>}{entries.length === 50 && page < 10000 && <button type="button" disabled={busy} onClick={() => void load(activeQuery, page + 1)}>Próxima página</button>}
    {['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member'].includes(role) && <form className="auth-form" onSubmit={create}><h3>Novo rascunho</h3><label htmlFor="knowledge-entry-title">Título</label><input id="knowledge-entry-title" name="title" required maxLength={200} /><label htmlFor="knowledge-body">Conteúdo</label><textarea id="knowledge-body" name="body" required maxLength={20000} /><button className="auth-submit" disabled={busy}>Salvar rascunho</button></form>}
  </section>;
}

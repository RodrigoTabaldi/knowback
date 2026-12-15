'use client';

import { FormEvent, useState } from 'react';
import { BookCheck, Search, Send, Sparkles } from 'lucide-react';

interface FoundEntry {
  id: string;
  title: string;
  body: string;
  status: string;
  version?: number;
}

export function AssistantPanel({ organizationId, organizationName }: { organizationId: string; organizationName: string }) {
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState('');
  const [results, setResults] = useState<FoundEntry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = question.trim();
    if (!term) return;
    setBusy(true);
    setError('');
    setAsked(term);
    try {
      const response = await fetch(
        `/api/organizations/${encodeURIComponent(organizationId)}/knowledge?q=${encodeURIComponent(term)}&page=0`,
        { credentials: 'same-origin', cache: 'no-store' },
      );
      if (!response.ok) throw new Error('Request failed');
      const data = (await response.json()) as FoundEntry[];
      setResults(data.filter(item => item.status === 'published'));
    } catch {
      setError('Não foi possível consultar a memória corporativa.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workspace-module assistant-stage" id="modulo-assistente" aria-labelledby="assistant-title">
      <div className="assistant-header">
        <div>
          <h3 id="assistant-title">Assistente IA — Consulta à Memória Corporativa</h3>
          <p className="module-subtitle">
            Consultas fundamentadas nos registros publicados e aprovados de {organizationName}.
          </p>
        </div>
        <span className="status-pill">
          <Sparkles size={12} aria-hidden="true" />
          Busca Lexical Ativa · Síntese LLM em desenvolvimento
        </span>
      </div>

      {asked && (
        <div className="assistant-thread">
          <div className="assistant-user-msg">
            <span className="avatar-badge">VC</span>
            <div>
              <div className="assistant-meta">Sua consulta</div>
              <p>{asked}</p>
            </div>
          </div>

          <div className="assistant-ai-card">
            <div className="assistant-ai-badge">
              <Sparkles size={13} aria-hidden="true" />
              KnowBack · Fontes Verificadas
            </div>
            {error ? (
              <p className="auth-error" role="alert">{error}</p>
            ) : results === null ? (
              <p>Consultando registros…</p>
            ) : results.length === 0 ? (
              <p className="module-empty">
                Nenhuma evidência publicada encontrada para &ldquo;{asked}&rdquo;. A KnowBack não inventa respostas sem fontes aprovadas.
              </p>
            ) : (
              <ol className="assistant-citations">
                {results.map((item, idx) => (
                  <li key={item.id}>
                    <div className="citation-num">{idx + 1}</div>
                    <div>
                      <strong>
                        {item.title} {item.version ? `(v${item.version})` : ''}
                      </strong>
                      <p>{item.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <div className="assistant-footer-note">
              <BookCheck size={14} aria-hidden="true" />
              <span>Respostas exibem apenas registros publicados na empresa; síntese generativa conectada ao RAG em construção.</span>
            </div>
          </div>
        </div>
      )}

      <form className="assistant-prompt-bar" onSubmit={ask}>
        <span className="kbd-pill" aria-hidden="true">
          <Search size={13} />
        </span>
        <input
          aria-label={`Perguntar à memória da ${organizationName}`}
          placeholder={`Perguntar à memória da ${organizationName}…`}
          value={question}
          onChange={e => setQuestion(e.target.value)}
          maxLength={200}
          required
        />
        <button className="assistant-send-btn" type="submit" disabled={busy} aria-label="Enviar consulta">
          <Send size={15} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

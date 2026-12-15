'use client';

import { FormEvent, useState } from 'react';
import { ArrowUp, BookCheck, Sparkles } from 'lucide-react';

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
    setResults(null);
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
    <>
      <header className="kb-section-head">
        <h2 id="assistant-title">Assistente</h2>
        <p>Pergunte como algo é feito na {organizationName}. A resposta mostra apenas registros publicados, sempre com a fonte.</p>
      </header>

      <div className="kb-assistant">
        <div className="kb-assistant-window">
          <div className="kb-assistant-bar">
            <span className="kb-assistant-lights" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="kb-assistant-name">Consulta à memória</span>
            <span className="kb-tag kb-tag-honest">
              <Sparkles size={12} aria-hidden="true" />
              Busca por palavras ativa. Respostas geradas por IA ainda em desenvolvimento.
            </span>
          </div>

          <div className="kb-assistant-thread" aria-live="polite">
            {!asked ? (
              <p className="kb-assistant-idle">
                Experimente perguntar sobre um processo, um sistema ou um erro recorrente. Se ninguém registrou e publicou ainda, a KnowBack diz isso em vez de inventar.
              </p>
            ) : (
              <>
                <div className="kb-msg kb-msg-user">
                  <span className="kb-msg-label">Sua consulta</span>
                  <p>{asked}</p>
                </div>
                <div className="kb-msg kb-msg-answer">
                  <span className="kb-msg-label">
                    <BookCheck size={13} aria-hidden="true" />
                    Fontes publicadas
                  </span>
                  {error ? (
                    <p className="kb-alert" role="alert">
                      {error}
                    </p>
                  ) : results === null ? (
                    <p className="kb-typing" aria-label="Consultando registros">
                      <i />
                      <i />
                      <i />
                    </p>
                  ) : results.length === 0 ? (
                    <p className="kb-empty">
                      Nenhuma evidência publicada encontrada para &ldquo;{asked}&rdquo;. A KnowBack não inventa respostas sem fontes aprovadas.
                    </p>
                  ) : (
                    <ol className="kb-citations">
                      {results.map((item, idx) => (
                        <li key={item.id} style={{ animationDelay: `${Math.min(idx, 6) * 50}ms` }}>
                          <span className="kb-citation-num">{idx + 1}</span>
                          <div>
                            <strong>
                              {item.title} {item.version ? <span className="kb-version">v{item.version}</span> : null}
                            </strong>
                            <p>{item.body}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </>
            )}
          </div>

          <form className="kb-prompt" onSubmit={ask}>
            <input
              id="assistant-question"
              aria-label={`Perguntar à memória da ${organizationName}`}
              placeholder={`Perguntar à memória da ${organizationName}…`}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              maxLength={200}
              required
            />
            <button className="kb-prompt-send" type="submit" disabled={busy || !question.trim()} aria-label="Enviar consulta">
              <ArrowUp size={16} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

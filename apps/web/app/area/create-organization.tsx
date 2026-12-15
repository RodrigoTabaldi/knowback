'use client';

import { FormEvent, useState } from 'react';

export function CreateOrganization({ onCreated }: { onCreated?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setCreated('');
    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), slug: form.get('slug') }),
      });
      if (!response.ok) {
        setError(
          response.status === 409
            ? 'Este identificador já está em uso.'
            : response.status === 401
              ? 'Sua sessão expirou. Entre novamente.'
              : 'Não foi possível criar a empresa. Verifique os dados e tente novamente.',
        );
        return;
      }
      const result: unknown = await response.json();
      if (!result || typeof result !== 'object' || !('id' in result) || typeof result.id !== 'string') throw new Error('Invalid response');
      setCreated(result.id);
      onCreated?.();
    } catch {
      setError('Não foi possível conectar ao serviço. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="kb-panel" aria-labelledby="create-org-title">
      <div className="kb-panel-head">
        <h3 id="create-org-title">Criar empresa</h3>
      </div>
      <p className="kb-muted kb-small">Crie um espaço e torne-se responsável pela administração.</p>
      <form className="kb-form" onSubmit={submit}>
        <div className="kb-field">
          <label htmlFor="organization-name">Nome da empresa</label>
          <input id="organization-name" name="name" required maxLength={200} placeholder="Ex.: Fluxo Engenharia" />
        </div>
        <div className="kb-field">
          <label htmlFor="organization-slug">Identificador</label>
          <input id="organization-slug" name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="slug-help" placeholder="fluxo-engenharia" />
          <span id="slug-help" className="kb-hint">
            Use letras minúsculas, números e hífens.
          </span>
        </div>
        {error && (
          <p className="kb-alert" role="alert">
            {error}
          </p>
        )}
        {created && (
          <p className="kb-notice" role="status">
            Empresa criada. Identificador interno: {created}
          </p>
        )}
        <button className="kb-btn kb-btn-primary kb-btn-block" type="submit" disabled={busy}>
          {busy ? 'Criando…' : 'Criar empresa'}
        </button>
      </form>
    </section>
  );
}

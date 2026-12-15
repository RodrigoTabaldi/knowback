'use client';

import { FormEvent, useState } from 'react';

export function CreateOrganization({ onCreated }: { onCreated?: () => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(''); setCreated('');
    try {
      const response = await fetch('/api/organizations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.get('name'), slug: form.get('slug') }) });
      if (!response.ok) {
        setError(response.status === 409 ? 'Este identificador já está em uso.' : response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível criar a empresa. Verifique os dados e tente novamente.');
        return;
      }
      const result: unknown = await response.json();
      if (!result || typeof result !== 'object' || !('id' in result) || typeof result.id !== 'string') throw new Error('Invalid response');
      setCreated(result.id);
      onCreated?.();
    } catch { setError('Não foi possível conectar ao serviço. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <section className="organization-create" aria-labelledby="create-org-title"><h2 id="create-org-title">Criar empresa</h2><p>Crie um espaço e torne-se responsável pela administração.</p>
    <form className="auth-form" onSubmit={submit}>
      <label htmlFor="organization-name">Nome da empresa</label><input id="organization-name" name="name" required maxLength={200} />
      <label htmlFor="organization-slug">Identificador</label><input id="organization-slug" name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="slug-help" />
      <span id="slug-help" className="field-help">Use letras minúsculas, números e hífens.</span>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {created && <p role="status">Empresa criada. Identificador interno: {created}</p>}
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Criando…' : 'Criar empresa'}</button>
    </form></section>;
}

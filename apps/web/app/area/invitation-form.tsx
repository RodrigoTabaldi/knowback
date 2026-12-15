'use client';

import { FormEvent, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function AcceptInvitation({ onJoined }: { onJoined: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const token = String(new FormData(form).get('token') ?? '').trim();
    setBusy(true);
    setMessage('');
    setSuccess(false);
    try {
      const response = await fetch('/api/organizations/invitations/accept', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error('Invalid invitation');
      form.reset();
      setSuccess(true);
      onJoined();
    } catch {
      setMessage('Não foi possível aceitar o convite. Verifique o código e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="kb-panel" aria-labelledby="accept-invite-title">
      <div className="kb-panel-head">
        <h3 id="accept-invite-title">Entrar em uma empresa</h3>
      </div>
      <p className="kb-muted kb-small">Cole o código de uso único enviado pelo administrador.</p>
      <form className="kb-form" onSubmit={submit}>
        <div className="kb-field">
          <label htmlFor="invitation-token">Código de convite</label>
          <input id="invitation-token" name="token" autoComplete="off" required minLength={43} maxLength={43} placeholder="43 caracteres" />
        </div>
        {message && (
          <p className="kb-alert" role="alert">
            {message}
          </p>
        )}
        {success && (
          <p className="kb-notice" role="status">
            Convite aceito.
          </p>
        )}
        <button className="kb-btn kb-btn-primary kb-btn-block" disabled={busy}>
          {busy ? 'Entrando…' : 'Aceitar convite'}
        </button>
      </form>
    </section>
  );
}

export function CreateInvitation({ organizationId }: { organizationId: string }) {
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState('');
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError(false);
    setToken('');
    setCopied(false);
    try {
      const response = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/invitations`, {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (!response.ok) throw new Error('Request failed');
      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== 'object' ||
        !('token' in result) ||
        typeof result.token !== 'string' ||
        !/^[A-Za-z0-9_-]{43}$/.test(result.token)
      ) {
        throw new Error('Invalid response');
      }
      setToken(result.token);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function copyToken() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard may be blocked in non-secure contexts. */
    }
  }

  return (
    <section className="kb-panel" aria-labelledby="invite-member-title">
      <div className="kb-panel-head">
        <h3 id="invite-member-title">Convidar colaborador</h3>
      </div>
      <p className="kb-muted kb-small">
        O código é de uso único, expira em 24 horas e concede acesso de membro. Compartilhe-o apenas com a pessoa convidada.
      </p>
      <div className="kb-row">
        <button className="kb-btn kb-btn-soft" type="button" disabled={busy} onClick={() => void create()}>
          {busy ? 'Criando…' : 'Criar código de convite'}
        </button>
      </div>
      {error && (
        <p className="kb-alert" role="alert">
          Não foi possível criar o convite.
        </p>
      )}
      {token && (
        <div className="kb-code-box" role="status">
          <p className="kb-code-line">
            Código: <code>{token}</code>
          </p>
          <button type="button" className="kb-btn kb-btn-ghost kb-btn-sm" onClick={() => void copyToken()}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      )}
    </section>
  );
}

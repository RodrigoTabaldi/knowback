'use client';

import { FormEvent, useState } from 'react';

export function AcceptInvitation({ onJoined }: { onJoined: () => void }) {
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [success, setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, token = String(new FormData(form).get('token') ?? '').trim();
    setBusy(true); setMessage(''); setSuccess(false);
    try {
      const response = await fetch('/api/organizations/invitations/accept', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      if (!response.ok) throw new Error('Invalid invitation');
      form.reset(); setSuccess(true); onJoined();
    } catch { setMessage('Não foi possível aceitar o convite. Verifique o código e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <section className="organization-create"><h2>Entrar em uma empresa</h2><form className="auth-form" onSubmit={submit}><label htmlFor="invitation-token">Código de convite</label><input id="invitation-token" name="token" autoComplete="off" required minLength={43} maxLength={43} />{message && <p role="alert">{message}</p>}{success && <p role="status">Convite aceito.</p>}<button className="auth-submit" disabled={busy}>{busy ? 'Entrando…' : 'Aceitar convite'}</button></form></section>;
}

export function CreateInvitation({ organizationId }: { organizationId: string }) {
  const [busy, setBusy] = useState(false), [token, setToken] = useState(''), [error, setError] = useState(false);
  async function create() {
    setBusy(true); setError(false); setToken('');
    try {
      const response = await fetch(`/api/organizations/${encodeURIComponent(organizationId)}/invitations`, { method: 'POST', credentials: 'same-origin' });
      if (!response.ok) throw new Error('Request failed');
      const result: unknown = await response.json();
      if (!result || typeof result !== 'object' || !('token' in result) || typeof result.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(result.token)) throw new Error('Invalid response');
      setToken(result.token);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <section><h3>Convidar colaborador</h3><p>O código é de uso único, expira em 24 horas e concede acesso de membro. Compartilhe-o apenas com a pessoa convidada.</p><button type="button" disabled={busy} onClick={create}>{busy ? 'Criando…' : 'Criar código de convite'}</button>{error && <p role="alert">Não foi possível criar o convite.</p>}{token && <p role="status">Código: <code>{token}</code></p>}</section>;
}

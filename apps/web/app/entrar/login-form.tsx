'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LoaderCircle } from 'lucide-react';

export function LoginForm() {
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? ''), password = String(form.get('password') ?? '');
    setState('loading'); setMessage('');
    try {
      const response = await fetch('/api/identity/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      if (!response.ok) {
        if (response.status === 401) {
          setMessage('E-mail ou senha inválidos.');
        } else if (response.status === 429) {
          setMessage('Muitas tentativas recentes. Aguarde alguns minutos e tente novamente.');
        } else if (response.status === 403) {
          setMessage('Origem da requisição não autorizada. Verifique o endereço de acesso.');
        } else if (response.status >= 500 || response.status === 404) {
          setMessage('Serviço de autenticação indisponível no momento. Verifique se a API está ativa e configurada.');
        } else {
          setMessage('Não foi possível entrar. Tente novamente mais tarde.');
        }
        setState('error'); return;
      }
      window.location.assign('/area');
      return;
    } catch { setMessage('Não foi possível conectar ao serviço. Tente novamente.'); setState('error'); }
  }
  async function logout() {
    setState('loading');
    try {
      const response = await fetch('/api/identity/logout', { method: 'POST', credentials: 'same-origin' });
      if (!response.ok) throw new Error('Logout failed');
      setState('idle');
    } catch { setMessage('Não foi possível encerrar a sessão. Tente novamente.'); setState('error'); }
  }
  if (state === 'success') return <div className="auth-success" role="status"><p>Sessão iniciada. Redirecionando para o espaço de trabalho…</p><Link className="auth-submit" href="/area">Abrir espaço de trabalho</Link><br /><button className="workspace-ghost-btn" type="button" onClick={logout}>Sair da conta</button></div>;
  return <form className="auth-form" onSubmit={submit}>
    <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" spellCheck={false} required maxLength={254} />
    <label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete="current-password" required maxLength={512} />
    {message && <p className="auth-error" role="alert">{message}</p>}
    <button className="auth-submit" type="submit" disabled={state === 'loading'}>{state === 'loading' ? <><LoaderCircle className="button-spinner" size={17} aria-hidden="true" />Entrando...</> : <>Entrar<ArrowRight size={16} aria-hidden="true" /></>}</button>
  </form>;
}

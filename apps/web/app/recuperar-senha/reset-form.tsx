'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, LoaderCircle } from 'lucide-react';

export function PasswordResetForm() {
  const [token, setToken] = useState('');
  const [mode, setMode] = useState<'request' | 'confirm'>('request');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token') ?? '';
    if (/^[A-Za-z0-9_-]{43}$/.test(t)) {
      setToken(t);
      setMode('confirm');
      window.history.replaceState({}, '', '/recuperar-senha');
    }
  }, []);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    setState('loading');
    setMessage('');
    try {
      const response = await fetch('/api/identity/password-reset/request', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        setMessage(response.status === 429 ? 'Muitas tentativas recentes. Aguarde alguns minutos.' : 'Não foi possível enviar a solicitação.');
        setState('error');
        return;
      }
      setState('done');
    } catch {
      setMessage('Não foi possível conectar ao serviço. Tente novamente.');
      setState('error');
    }
  }

  async function submitConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const confirmPassword = String(form.get('confirmPassword') ?? '');
    if (password !== confirmPassword) {
      setMessage('A confirmação de senha deve ser igual à nova senha.');
      setState('error');
      return;
    }
    setState('loading');
    setMessage('');
    try {
      const response = await fetch('/api/identity/password-reset/confirm', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      if (!response.ok) {
        setMessage('Verifique a senha (mínimo 12 caracteres) ou solicite um novo link.');
        setState('error');
        return;
      }
      const data = (await response.json()) as { reset?: boolean };
      if (!data.reset) {
        setMessage('Link expirado ou já utilizado. Solicite uma nova recuperação.');
        setState('error');
        return;
      }
      setState('done');
    } catch {
      setMessage('Não foi possível conectar ao serviço. Tente novamente.');
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <div className="auth-success" role="status">
        <p className="verify-success">
          <CheckCircle2 size={18} aria-hidden="true" />
          {mode === 'request'
            ? 'Solicitação recebida. Se o e-mail estiver verificado, enviaremos o link de recuperação.'
            : 'Senha atualizada e sessões anteriores encerradas com segurança.'}
        </p>
        <Link className="auth-submit" href="/entrar">
          Ir para o login
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (mode === 'confirm') {
    return (
      <form className="auth-form" onSubmit={submitConfirm}>
        <label htmlFor="new-password">Nova senha</label>
        <input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={512} />
        <p className="field-help">Mínimo de 12 caracteres.</p>

        <label htmlFor="confirm-new-password">Confirmar nova senha</label>
        <input id="confirm-new-password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={512} />

        {message && (
          <p className="auth-error" role="alert">
            {message}
          </p>
        )}

        <button className="auth-submit" type="submit" disabled={state === 'loading'}>
          {state === 'loading' ? (
            <>
              <LoaderCircle className="button-spinner" size={17} aria-hidden="true" />
              Salvando…
            </>
          ) : (
            <>
              Redefinir senha
              <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    );
  }

  return (
    <form className="auth-form" onSubmit={submitRequest}>
      <label htmlFor="reset-email">E-mail da conta</label>
      <input id="reset-email" name="email" type="email" autoComplete="email" required maxLength={254} />

      {message && (
        <p className="auth-error" role="alert">
          {message}
        </p>
      )}

      <button className="auth-submit" type="submit" disabled={state === 'loading'}>
        {state === 'loading' ? (
          <>
            <LoaderCircle className="button-spinner" size={17} aria-hidden="true" />
            Enviando…
          </>
        ) : (
          <>
            Solicitar recuperação
            <ArrowRight size={16} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, LoaderCircle } from 'lucide-react';

export function RegisterForm() {
  const [state, setState] = useState<'idle' | 'loading' | 'submitted' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get('fullName') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const confirmPassword = String(form.get('confirmPassword') ?? '');
    const acceptTerms = form.get('acceptTerms') === 'on';
    const acceptPrivacy = form.get('acceptPrivacy') === 'on';

    if (password !== confirmPassword) {
      setMessage('A confirmação de senha deve ser igual à senha informada.');
      setState('error');
      return;
    }

    setState('loading');
    setMessage('');
    try {
      const response = await fetch('/api/identity/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, confirmPassword, acceptTerms, acceptPrivacy }),
      });
      if (!response.ok) {
        if (response.status === 429) {
          setMessage('Muitas tentativas recentes. Aguarde alguns minutos e tente novamente.');
        } else if (response.status === 400) {
          setMessage('Verifique os dados informados, o comprimento da senha e os aceites obrigatórios.');
        } else if (response.status === 403) {
          setMessage('Origem da requisição não autorizada. Verifique o endereço de acesso.');
        } else if (response.status >= 500 || response.status === 404) {
          setMessage('Serviço de cadastro indisponível no momento. Verifique se a API está ativa e configurada.');
        } else {
          setMessage('Não foi possível concluir o cadastro agora. Tente novamente mais tarde.');
        }
        setState('error');
        return;
      }
      try {
        const loginRes = await fetch('/api/identity/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          window.location.assign('/area');
          return;
        }
      } catch {
        // Fallback to manual login view if auto-login cannot complete.
      }
      setState('submitted');
    } catch {
      setMessage('Não foi possível conectar ao serviço. Tente novamente.');
      setState('error');
    }
  }

  if (state === 'submitted') {
    return (
      <div className="auth-success" role="status">
        <p className="verify-success">
          <CheckCircle2 size={18} aria-hidden="true" />
          Conta criada! Você já pode entrar na sua conta.
        </p>
        <p className="field-help">Acesse sua conta agora mesmo com seu e-mail e senha.</p>
        <Link className="auth-submit" href="/entrar">
          Ir para o login
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <label htmlFor="fullName">Nome completo</label>
      <input id="fullName" name="fullName" type="text" autoComplete="name" required maxLength={200} />

      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" autoComplete="email" spellCheck={false} required maxLength={254} />

      <label htmlFor="password">Senha</label>
      <input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={512} />
      <p className="field-help">Use uma senha forte com pelo menos 12 caracteres.</p>

      <label htmlFor="confirmPassword">Confirmar senha</label>
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={512} />

      <label className="auth-checkbox">
        <input type="checkbox" name="acceptTerms" required />
        <span>Li e aceito os Termos de Uso da plataforma em desenvolvimento.</span>
      </label>

      <label className="auth-checkbox">
        <input type="checkbox" name="acceptPrivacy" required />
        <span>Concordo com a Política de Privacidade e o tratamento mínimo de dados.</span>
      </label>

      {message && (
        <p className="auth-error" role="alert">
          {message}
        </p>
      )}

      <button className="auth-submit" type="submit" disabled={state === 'loading'}>
        {state === 'loading' ? (
          <>
            <LoaderCircle className="button-spinner" size={17} aria-hidden="true" />
            Criando conta…
          </>
        ) : (
          <>
            Criar conta
            <ArrowRight size={16} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

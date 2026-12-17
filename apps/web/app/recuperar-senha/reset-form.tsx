'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, LoaderCircle, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../brand-logo';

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
        setMessage(
          response.status === 429
            ? 'Muitas tentativas recentes. Aguarde alguns minutos.'
            : 'Não foi possível enviar a solicitação.'
        );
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

  return (
    <div className="w-full max-w-md p-10 space-y-7 bg-[#13101b]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl">
      <div className="flex flex-col items-center text-center">
        <Link href="/" aria-label="Início da KnowBack" className="mb-5 inline-flex items-center">
          <BrandLogo />
        </Link>
        <h1 className="text-2xl font-bold text-[#f7f5ff] tracking-tight">
          {mode === 'request' ? 'Recuperar senha' : 'Definir nova senha'}
        </h1>
        <p className="mt-1.5 text-sm text-[#bcb8ca]">
          {mode === 'request'
            ? 'Informe seu e-mail verificado para receber um link de redefinição.'
            : 'Escolha uma nova senha segura com pelo menos 12 caracteres.'}
        </p>
      </div>

      {state === 'done' ? (
        <div className="space-y-4 text-center" role="status">
          <p className="inline-flex items-center justify-center gap-2 text-sm text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-4 py-3 w-full">
            <CheckCircle2 size={17} aria-hidden="true" />
            {mode === 'request'
              ? 'Se existir uma conta verificada para esse e-mail, enviaremos o link de recuperação.'
              : 'Senha redefinida com sucesso!'}
          </p>
          <Link
            href="/entrar"
            className="inline-flex items-center justify-center w-full py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] rounded-xl text-white font-semibold transition-all duration-300"
          >
            Voltar ao login
          </Link>
        </div>
      ) : mode === 'request' ? (
        <form className="space-y-7" onSubmit={submitRequest}>
          <div className="relative z-0">
            <input
              id="reset_email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              maxLength={254}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="reset_email"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <Mail className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              E-mail da conta
            </label>
          </div>

          {message && (
            <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2" role="alert">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={state === 'loading'}
            className="group w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#13101b] focus:ring-[#a982ff] transition-all duration-300 cursor-pointer"
          >
            {state === 'loading' ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Enviando...
              </>
            ) : (
              <>
                Solicitar recuperação
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form className="space-y-6" onSubmit={submitConfirm}>
          <div className="relative z-0">
            <input
              id="reset_password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={512}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="reset_password"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              <Lock className="inline-block mr-2 -mt-1 text-[#b69aff]" size={15} />
              Nova senha (mín. 12 caracteres)
            </label>
          </div>

          <div className="relative z-0">
            <input
              id="reset_confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={512}
              className="block py-2.5 px-0 w-full text-sm text-white bg-transparent border-0 border-b-2 border-white/25 appearance-none focus:outline-none focus:ring-0 focus:border-[#a982ff] peer"
              placeholder=" "
              required
            />
            <label
              htmlFor="reset_confirmPassword"
              className="absolute text-sm text-[#bcb8ca] duration-300 transform -translate-y-7 scale-75 top-3 z-10 pointer-events-none origin-[0] peer-focus:left-0 peer-focus:text-[#c8b3ff] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-7"
            >
              Confirmar nova senha
            </label>
          </div>

          {message && (
            <p className="text-xs text-red-300 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2" role="alert">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={state === 'loading'}
            className="group w-full flex items-center justify-center py-3 px-4 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 rounded-xl text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#13101b] focus:ring-[#a982ff] transition-all duration-300 cursor-pointer"
          >
            {state === 'loading' ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Salvando...
              </>
            ) : (
              <>
                Redefinir senha
                <ArrowRight className="ml-2 h-4 w-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}

      <div className="flex items-center justify-between gap-3 pt-4 text-xs border-t border-white/10">
        <Link
          href="/entrar"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-[#7c3aed]/20 border border-white/10 hover:border-[#a982ff]/50 text-[#d7c5ff] hover:text-white font-medium transition-all duration-200"
        >
          Voltar ao login
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 text-[#bcb8ca] hover:text-white font-medium transition-all duration-200"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

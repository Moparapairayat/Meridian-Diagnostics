'use client';

import Link from 'next/link';
import { useActionState, useRef } from 'react';
import { ChevronRight, UsersRound } from 'lucide-react';
import { IconInput, PasswordInput } from '@/components/ui/IconInput';
import { Alert } from '@/components/ui/primitives';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { labelClass } from '@/components/ui/styles';
import { login, type LoginState } from './actions';

export interface DemoAccount {
  email: string;
  role: string;
  branch: string;
}

export function LoginForm({ next, demoAccounts, demoPassword }: { next: string; demoAccounts?: DemoAccount[]; demoPassword?: string }) {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Demo helper (demo mode only): fills the demo email, and with a demo
  // password configured, fills it too and signs in straight away.
  const fillAccount = (email: string) => {
    if (emailRef.current) emailRef.current.value = email;
    const password = document.getElementById('password') as HTMLInputElement | null;
    if (demoPassword && password) {
      password.value = demoPassword;
      formRef.current?.requestSubmit();
    } else {
      password?.focus();
    }
  };

  return (
    <div className="space-y-5">
      <form ref={formRef} action={formAction} className="space-y-4" noValidate>
        {state.error && <Alert tone="danger">{state.error}</Alert>}
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1.5">
          <label htmlFor="email" className={labelClass}>
            Work email
          </label>
          <IconInput
            filled
            ref={emailRef}
            icon="mail"
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            placeholder="name@meridian.example"
            required
            defaultValue={state.email}
            aria-invalid={state.error ? true : undefined}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <PasswordInput filled id="password" name="password" autoComplete="current-password" required aria-invalid={state.error ? true : undefined} />
        </div>
        <div className="space-y-3 pt-1">
          <SubmitButton pendingText="Signing in…" variant="dark" pill>
            Sign in
          </SubmitButton>
          <p className="text-center">
            <Link href="/forgot-password" className="text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              Forgot your password?
            </Link>
          </p>
        </div>
      </form>

      {demoAccounts && demoAccounts.length > 0 && (
        <details className="group rounded-lg border border-line bg-surface shadow-xs">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 text-sm font-semibold whitespace-nowrap text-ink [&::-webkit-details-marker]:hidden">
            <UsersRound aria-hidden="true" className="size-4 text-primary" />
            Demo accounts
            <span className="ml-auto text-xs font-normal whitespace-nowrap text-ink-muted">{demoPassword ? 'One click' : 'Email only'}</span>
            <ChevronRight aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-90" />
          </summary>
          <ul className="border-t border-line p-1.5">
            {demoAccounts.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  onClick={() => fillAccount(a.email)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-canvas"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">{a.role}</span>
                    <span className="block truncate font-mono text-xs text-ink-muted">{a.email}</span>
                  </span>
                  <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-2">{a.branch}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
            {demoPassword ? (
              <>
                Pick an account to sign in. All demo accounts use the password{' '}
                <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-ink">{demoPassword}</code>. All data is synthetic.
              </>
            ) : (
              'All demo accounts share the demo password for this deployment. All data is synthetic.'
            )}
          </p>
        </details>
      )}
    </div>
  );
}

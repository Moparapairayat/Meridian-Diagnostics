'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { IconInput, PasswordInput } from '@/components/ui/IconInput';
import { Alert } from '@/components/ui/primitives';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { labelClass } from '@/components/ui/styles';
import { login, type LoginState } from './actions';
import { DemoSignIn } from './DemoSignIn';

export function LoginForm({ next, demoMode }: { next: string; demoMode: boolean }) {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-4" noValidate>
        {state.error && <Alert tone="danger">{state.error}</Alert>}
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1.5">
          <label htmlFor="email" className={labelClass}>
            Work email
          </label>
          <IconInput
            filled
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

      {demoMode && <DemoSignIn next={next} />}
    </div>
  );
}

'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { ChevronRight, LoaderCircle, LogIn, UsersRound } from 'lucide-react';
import { Alert } from '@/components/ui/primitives';
import { DEMO_ROLES } from '@/lib/auth/demo-accounts';
import { demoSignIn, type DemoSignInState } from './actions';

/**
 * Demo mode only: one button per demo role. Each button posts just the role
 * key; the server signs in. No address or password is ever in this component.
 */
export function DemoSignIn({ next }: { next: string }) {
  const [state, formAction] = useActionState<DemoSignInState, FormData>(demoSignIn, {});

  return (
    <details className="group rounded-lg border border-line bg-surface shadow-xs" open={!!state.error || undefined}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 text-sm font-semibold whitespace-nowrap text-ink [&::-webkit-details-marker]:hidden">
        <UsersRound aria-hidden="true" className="size-4 text-primary" />
        Demo sign-in
        <span className="ml-auto text-xs font-normal whitespace-nowrap text-ink-muted">One click</span>
        <ChevronRight aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-90" />
      </summary>
      <form action={formAction} className="border-t border-line p-1.5">
        <input type="hidden" name="next" value={next} />
        {state.error && (
          <div className="p-1.5">
            <Alert tone="danger">{state.error}</Alert>
          </div>
        )}
        <ul>
          {DEMO_ROLES.map((r) => (
            <li key={r.key}>
              <RoleButton roleKey={r.key} label={r.label} branch={r.branch} />
            </li>
          ))}
        </ul>
      </form>
      <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
        Signs you in to a shared demo account for that role. All data is synthetic.
      </p>
    </details>
  );
}

function RoleButton({ roleKey, label, branch }: { roleKey: string; label: string; branch: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get('role') === roleKey;
  return (
    <button
      type="submit"
      name="role"
      value={roleKey}
      disabled={pending}
      aria-label={`Sign in as ${label}, ${branch} branch (demo)`}
      className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-canvas disabled:opacity-60"
    >
      {mine ? (
        <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin text-primary" />
      ) : (
        <LogIn aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      )}
      <span className="min-w-0 flex-1 text-sm font-medium text-ink">
        {mine ? 'Signing in…' : `Sign in as ${label} (demo)`}
      </span>
      <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-2">{branch}</span>
    </button>
  );
}

'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { ChevronRight, LoaderCircle, Search, SearchX, Timer, UserPlus } from 'lucide-react';
import { BranchBadge, StatusBadge } from '@/components/staff/StatusBadge';
import { Alert, EmptyState } from '@/components/ui/primitives';
import { buttonClass, inputClass } from '@/components/ui/styles';
import { SEX_LABELS, formatDhakaDate } from '@/lib/format';
import { searchPatients, type SearchState } from './actions';

const BY_LABEL = { code: 'Patient ID', phone: 'mobile number', name: 'name' } as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function SearchClient({ canRegister }: { canRegister: boolean }) {
  const [state, formAction, pending] = useActionState<SearchState, FormData>(searchPatients, { attempt: 0 });

  return (
    <div className="space-y-6">
      <form key={state.attempt} action={formAction} role="search" className="rounded-xl border border-line bg-surface p-5 shadow-xs sm:p-6">
        <label htmlFor="q" className="block text-sm font-semibold text-ink">
          Patient ID, mobile number or name
        </label>
        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted" />
            <input
              id="q"
              name="q"
              type="search"
              autoComplete="off"
              autoFocus
              defaultValue={state.query}
              placeholder="MD-2026-00012, 01712345678 or Rahim"
              className={`${inputClass} h-13 pl-12 text-[1.05rem]`}
              aria-describedby="q-hint"
            />
          </div>
          <button type="submit" className={`${buttonClass({ size: 'lg' })} h-13 sm:w-36`} disabled={pending}>
            {pending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Search aria-hidden="true" />}
            {pending ? 'Searching…' : 'Search'}
          </button>
        </div>
        <p id="q-hint" className="mt-2.5 text-sm text-ink-muted">
          Searches all five branches. The text you type is never stored in the audit log.
        </p>
      </form>

      {state.error && <Alert tone="danger">{state.error}</Alert>}

      {state.results && (
        <section aria-labelledby="results-heading" className="animate-fade-up">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="results-heading" className="text-[1.02rem] font-semibold text-ink" aria-live="polite">
              {state.results.length === 0
                ? `No patient found by ${BY_LABEL[state.by!]}`
                : `${state.results.length} patient${state.results.length === 1 ? '' : 's'} found by ${BY_LABEL[state.by!]}`}
            </h2>
            <span className="tabular inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-line">
              <Timer aria-hidden="true" className="size-3.5 text-primary" />
              {state.elapsedMs} ms
            </span>
          </div>

          {state.results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nobody matches that search"
              description="Check the Patient ID or number. Returning patients should never be registered twice."
              action={
                canRegister ? (
                  <Link href="/staff/register" className={buttonClass({ variant: 'secondary' })}>
                    <UserPlus aria-hidden="true" />
                    Register a new patient
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              {state.results.map((r) => (
                <li key={r.id} className="border-b border-line last:border-0">
                  <Link href={`/staff/patients/${r.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#fcfbf9]">
                    <span aria-hidden="true" className="hidden size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary-ink sm:grid">
                      {initials(r.fullName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink group-hover:text-primary">{r.fullName}</span>
                      <span className="tabular mt-0.5 block text-sm text-ink-muted">
                        <span className="font-mono">{r.patientCode}</span> · {r.ageYears} y · {SEX_LABELS[r.sex] ?? r.sex} · <span className="font-mono">{r.phoneMasked}</span>
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-2 lg:hidden">
                        <BranchBadge name={r.branchName} code={r.branchCode} />
                        {r.latestStatus && <StatusBadge status={r.latestStatus} />}
                      </span>
                    </span>
                    <span className="hidden items-center gap-3 lg:flex">
                      <BranchBadge name={r.branchName} code={r.branchCode} />
                      {r.latestStatus ? (
                        <span className="flex w-44 items-center justify-end gap-2">
                          <StatusBadge status={r.latestStatus} />
                          <span className="tabular text-xs text-ink-muted">{formatDhakaDate(r.latestOrderAt!)}</span>
                        </span>
                      ) : (
                        <span className="w-44 text-right text-xs text-ink-muted">No orders</span>
                      )}
                    </span>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

'use client';

import { ChevronDown, UsersRound } from 'lucide-react';
import { useRef } from 'react';
import { t, type Lang } from '@/lib/i18n';
import type { DemoPatient } from '@/lib/portal/demo-patients';

/**
 * Demo helper: picks a seeded demo patient and fills the Patient ID and mobile
 * fields of the portal form. `popover` opens a small menu (used outside the
 * card on wide screens); `inline` expands in place (phones and tablets).
 */
export function DemoPatients({
  lang,
  patients,
  variant,
  className = '',
}: {
  lang: Lang;
  patients: DemoPatient[];
  variant: 'popover' | 'inline';
  className?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  const fill = (p: DemoPatient) => {
    const code = document.getElementById('patientCode') as HTMLInputElement | null;
    const phone = document.getElementById('phone') as HTMLInputElement | null;
    if (!code || !phone) return;
    code.value = p.patientCode;
    phone.value = p.phone;
    if (ref.current) ref.current.open = false;
    // Move on to the Continue button, which is the next thing to press.
    code.form?.querySelector<HTMLButtonElement>('button[type=button]')?.focus();
  };

  const popover = variant === 'popover';
  return (
    <details ref={ref} className={`group relative ${className}`}>
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden ${
          popover
            ? 'min-h-11 rounded-md border border-line-strong bg-surface px-3 shadow-xs hover:border-brand-gold hover:bg-gold-soft'
            : 'min-h-11 rounded-lg border border-line bg-surface px-4 shadow-xs'
        }`}
      >
        <UsersRound aria-hidden="true" className="size-4 text-primary" />
        {t(lang, 'portal.demoPatients')}
        <ChevronDown aria-hidden="true" className={`size-4 text-ink-muted transition-transform group-open:rotate-180 ${popover ? '' : 'ml-auto'}`} />
      </summary>
      <div
        className={
          popover
            ? 'absolute top-full right-0 z-20 mt-2 w-72 rounded-lg border border-line bg-surface p-1.5 shadow-md'
            : 'mt-2 rounded-lg border border-line bg-surface p-1.5'
        }
      >
        <ul>
          {patients.map((p, i) => (
            <li key={p.patientCode}>
              <button
                type="button"
                onClick={() => fill(p)}
                className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-gold-soft"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">
                    {t(lang, 'portal.demoPatient')} {i + 1}
                  </span>
                  <span className="tabular block truncate font-mono text-xs text-ink-muted">
                    {p.patientCode} · {p.phone}
                  </span>
                </span>
                <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-2">{p.language === 'bn' ? 'বাংলা' : 'English'}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-3 pt-2 pb-1 text-xs text-ink-muted">{t(lang, 'portal.demoPatientsNote')}</p>
      </div>
    </details>
  );
}

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { BranchBadge, StatusBadge, StatusStepper } from '@/components/staff/StatusBadge';

/** Identity card for an order detail screen (lab, review). */
export function OrderHeader({
  back,
  orderNo,
  status,
  retestCount,
  retestReason,
  patient,
  branch,
  meta,
}: {
  back: { href: string; label: string };
  orderNo: string;
  status: string;
  retestCount: number;
  retestReason?: string | null;
  patient: { patient_code: string; full_name: string; age_years: number; sex: string } | null;
  branch: { name: string; code: string } | null;
  meta: { label: string; value: ReactNode }[];
}) {
  return (
    <div className="space-y-4">
      <Link href={back.href} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {back.label}
      </Link>
      <section className="animate-fade-up overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <p className="tabular font-mono text-xs text-ink-muted">
              {patient?.patient_code} · {orderNo}
            </p>
            <h1 className="mt-1 font-display text-[1.75rem] leading-tight font-semibold tracking-[-0.015em] text-ink">{patient?.full_name}</h1>
            <p className="mt-1 text-sm text-ink-2">
              {patient?.age_years} years · <span className="capitalize">{patient?.sex}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {branch && <BranchBadge name={branch.name} code={branch.code} />}
            <StatusBadge status={status} />
          </div>
        </div>
        <div className="border-t border-line px-5 py-4 sm:px-6">
          <StatusStepper status={status} retest={retestCount} />
        </div>
        <dl className="grid gap-4 border-t border-line bg-[#fcfbf9] px-5 py-4 text-sm sm:grid-cols-3 sm:px-6">
          {meta.map((m) => (
            <div key={m.label}>
              <dt className="text-xs text-ink-muted">{m.label}</dt>
              <dd className="tabular mt-0.5 font-medium text-ink">{m.value}</dd>
            </div>
          ))}
        </dl>
        {retestCount > 0 && retestReason && (
          <p className="flex items-start gap-2 rounded-b-xl border-t border-warning-border bg-warning-bg px-5 py-3 text-sm text-warning-fg sm:px-6">
            <RotateCcw aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="font-semibold">Re-test requested{retestCount > 1 ? ` (×${retestCount})` : ''}:</strong> {retestReason}
            </span>
          </p>
        )}
      </section>
    </div>
  );
}

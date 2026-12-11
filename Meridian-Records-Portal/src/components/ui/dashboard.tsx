import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/* Dashboard building blocks: stat tiles, panels and simple bar rows. */

export type Accent = 'teal' | 'amber' | 'blue' | 'green' | 'clay' | 'rose';

const ACCENT: Record<Accent, { chip: string; bar: string; text: string }> = {
  teal: { chip: 'bg-primary-soft text-primary', bar: 'bg-primary', text: 'text-primary-ink' },
  amber: { chip: 'bg-warning-bg text-[#a25c10]', bar: 'bg-[#d08a2b]', text: 'text-warning-fg' },
  blue: { chip: 'bg-info-bg text-info', bar: 'bg-[#3b78b0]', text: 'text-info' },
  green: { chip: 'bg-success-bg text-success', bar: 'bg-[#2f8a5b]', text: 'text-success' },
  clay: { chip: 'bg-[#f7ece4] text-clay', bar: 'bg-[#b8703f]', text: 'text-clay' },
  rose: { chip: 'bg-danger-bg text-danger', bar: 'bg-danger', text: 'text-danger' },
};

export function StatCard({
  icon: Icon,
  accent = 'teal',
  value,
  label,
  note,
  href,
}: {
  icon: LucideIcon;
  accent?: Accent;
  value: ReactNode;
  label: string;
  note?: ReactNode;
  href?: string;
}) {
  const a = ACCENT[accent];
  const body = (
    <>
      <div className="flex items-center gap-4">
        <span className={`grid size-12 shrink-0 place-items-center rounded-full ${a.chip}`}>
          <Icon aria-hidden="true" className="size-[1.35rem]" />
        </span>
        <span className="min-w-0">
          <span className="tabular block text-[1.75rem] leading-none font-semibold tracking-[-0.02em] text-ink">{value}</span>
          <span className="mt-1.5 block truncate text-sm text-ink-muted">{label}</span>
        </span>
      </div>
      {note && <p className="mt-4 border-t border-line pt-3 text-[0.82rem] text-ink-2">{note}</p>}
    </>
  );
  const cls = 'block h-full rounded-xl border border-line bg-surface p-5 shadow-xs transition-[box-shadow,border-color] duration-200';
  return href ? (
    <Link href={href} className={`${cls} hover:border-line-strong hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = '',
  bodyClass = 'p-5',
  id,
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className={`flex min-w-0 flex-col rounded-xl border border-line bg-surface shadow-xs ${className}`}>
      <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-4">
        <h2 id={id} className="text-[1.02rem] font-semibold text-ink">
          {title}
        </h2>
        {action}
      </div>
      <div className={`min-w-0 flex-1 ${bodyClass}`}>{children}</div>
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-9 items-center rounded-md px-2 text-sm font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-primary">
      {children}
    </Link>
  );
}

/** Labelled horizontal bar with a value; the bar is decorative, the number is the data. */
export function BarRow({ label, value, max, accent = 'teal', suffix }: { label: string; value: number; max: number; accent?: Accent; suffix?: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <li className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm">
      <span className="truncate text-ink-2">{label}</span>
      <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-sunken">
        <span className={`block h-full rounded-full ${ACCENT[accent].bar} transition-[width] duration-700`} style={{ width: `${Math.max(pct, value > 0 ? 4 : 0)}%` }} />
      </span>
      <span className="tabular text-right font-semibold text-ink">
        {value}
        {suffix}
      </span>
    </li>
  );
}

/** Small count chip for section headers. */
export function CountPill({ n, label }: { n: number; label?: string }) {
  return (
    <span className="tabular inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink-2 ring-1 ring-line">
      {n}
      {label && <span className="font-normal text-ink-muted">{label}</span>}
    </span>
  );
}

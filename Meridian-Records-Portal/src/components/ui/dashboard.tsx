import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/* Dashboard building blocks: stat tiles, panels and simple bar rows. */

export type Accent = 'teal' | 'amber' | 'blue' | 'green' | 'clay' | 'rose';

const ACCENT: Record<Accent, { chip: string; bar: string; text: string }> = {
  teal: { chip: 'bg-primary-soft text-primary', bar: 'bg-primary', text: 'text-primary-ink' },
  amber: { chip: 'bg-gold-soft text-gold-ink', bar: 'bg-brand-gold', text: 'text-gold-ink' },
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

/* ---------- Overview v2: gradient tiles, donut, week strip ---------- */

export type Tone = 'teal' | 'gold' | 'coral' | 'deep';

// Pastel tiles carry ink text (>= 8:1); the deep tile carries white text (>= 7:1).
const TONE: Record<Tone, { card: string; icon: string; chip: string; text: string; sub: string }> = {
  teal: {
    card: 'bg-linear-135 from-[#dcf2ef] to-[#9fd9d1]',
    icon: 'bg-white/70 text-primary-ink',
    chip: 'bg-white/70 text-ink',
    text: 'text-ink',
    sub: 'text-ink',
  },
  gold: {
    card: 'bg-linear-135 from-[#fdf3d2] to-[#f2cb63]',
    icon: 'bg-white/70 text-gold-ink',
    chip: 'bg-white/70 text-ink',
    text: 'text-ink',
    sub: 'text-ink',
  },
  coral: {
    card: 'bg-linear-135 from-[#fde7dd] to-[#f4b49c]',
    icon: 'bg-white/70 text-clay',
    chip: 'bg-white/70 text-ink',
    text: 'text-ink',
    sub: 'text-ink',
  },
  deep: {
    card: 'bg-linear-135 from-[#0f7a7f] to-[#0b4553]',
    icon: 'bg-white/15 text-white',
    chip: 'bg-white/15 text-white',
    text: 'text-white',
    sub: 'text-white',
  },
};

/** Bright stat tile: icon + label, big number, and a small note chip. */
export function GradientStat({
  icon: Icon,
  tone,
  label,
  value,
  chip,
  caption,
  href,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: ReactNode;
  chip?: ReactNode;
  caption?: string;
  href?: string;
}) {
  const t = TONE[tone];
  const body = (
    <>
      <span className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${t.icon}`}>
          <Icon aria-hidden="true" className="size-[1.15rem]" />
        </span>
        <span className={`text-sm leading-snug font-semibold sm:text-[0.95rem] ${t.text}`}>{label}</span>
      </span>
      <span className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-4 sm:pt-5">
        <span className={`tabular text-[1.75rem] leading-none font-bold tracking-[-0.02em] sm:text-[2.1rem] ${t.text}`}>{value}</span>
        {(chip !== undefined || caption) && (
          <span className="flex flex-col items-end gap-1 text-right">
            {chip !== undefined && <span className={`tabular rounded-full px-2.5 py-1 text-xs font-semibold ${t.chip}`}>{chip}</span>}
            {caption && <span className={`text-[0.72rem] font-medium ${t.sub}`}>{caption}</span>}
          </span>
        )}
      </span>
    </>
  );
  const cls = `relative flex h-full flex-col overflow-hidden rounded-2xl p-4 shadow-sm sm:p-5 ${t.card}`;
  return href ? (
    <Link href={href} className={`${cls} transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

/** Ring chart; the legend beside it carries every number, so the ring is decorative. */
export function Donut({ slices, centre, centreLabel }: { slices: DonutSlice[]; centre: string; centreLabel: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-sunken)" strokeWidth="12" />
          {total > 0 &&
            slices.map((s) => {
              const len = (s.value / total) * c;
              const dash = Math.max(len - 1.2, 0);
              const el = (
                <circle
                  key={s.label}
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <span className="absolute inset-0 grid place-content-center text-center">
          <span className="tabular block text-[1.9rem] leading-none font-bold text-ink">{centre}</span>
          <span className="mt-1 block text-[0.7rem] font-medium text-ink-muted">{centreLabel}</span>
        </span>
      </div>
      <ul className="min-w-40 flex-1 space-y-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 text-ink-2">{s.label}</span>
            <span className="tabular font-semibold text-ink">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mon–Sun of this week with order counts; today is highlighted. */
export function WeekStrip({ days }: { days: { day: string; orders: number | null; today: boolean }[] }) {
  return (
    <ol className="grid grid-cols-7 gap-1.5">
      {days.map((d) => {
        const date = new Date(`${d.day}T12:00:00+06:00`);
        const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short' }).format(date);
        return (
          <li
            key={d.day}
            aria-current={d.today ? 'date' : undefined}
            className={`flex flex-col items-center rounded-xl py-2 text-center ${d.today ? 'bg-primary text-white shadow-sm' : 'bg-canvas text-ink-2 ring-1 ring-line'}`}
          >
            <span className="text-[0.7rem] font-medium">{weekday}</span>
            <span className="tabular mt-0.5 text-sm font-bold">{date.getUTCDate()}</span>
            <span className={`tabular mt-1 text-[0.68rem] ${d.today ? 'text-white' : 'text-ink-muted'}`}>
              {d.orders === null ? '·' : d.orders}
              <span className="sr-only"> orders</span>
            </span>
          </li>
        );
      })}
    </ol>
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

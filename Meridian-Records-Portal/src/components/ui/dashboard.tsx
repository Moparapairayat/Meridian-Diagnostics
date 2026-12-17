import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';

/* Dashboard building blocks: panels, KPI cards, trend chips, a month calendar and an area chart. */

export type Tone = 'teal' | 'gold' | 'coral' | 'green' | 'blue';

export const TONE: Record<Tone, { soft: string; ink: string; solid: string; tile: string }> = {
  teal: {
    soft: 'bg-primary-soft',
    ink: 'text-primary',
    solid: '#0d6b70',
    tile: 'bg-linear-145 from-[#35c2ba] to-[#0b6066] shadow-[0_6px_14px_-4px_rgb(13_107_112/0.55)]',
  },
  gold: {
    soft: 'bg-gold-soft',
    ink: 'text-gold-ink',
    solid: '#e8b038',
    tile: 'bg-linear-145 from-[#fbd56a] to-[#df9414] shadow-[0_6px_14px_-4px_rgb(223_148_20/0.55)]',
  },
  coral: {
    soft: 'bg-[#fdebe4]',
    ink: 'text-clay',
    solid: '#e07a5a',
    tile: 'bg-linear-145 from-[#fbab8c] to-[#d9572f] shadow-[0_6px_14px_-4px_rgb(217_87_47/0.5)]',
  },
  green: {
    soft: 'bg-success-bg',
    ink: 'text-success',
    solid: '#2f8a5b',
    tile: 'bg-linear-145 from-[#5ccf96] to-[#1f7a50] shadow-[0_6px_14px_-4px_rgb(31_122_80/0.5)]',
  },
  blue: {
    soft: 'bg-info-bg',
    ink: 'text-info',
    solid: '#3b78b0',
    tile: 'bg-linear-145 from-[#6cb1f0] to-[#2a62a6] shadow-[0_6px_14px_-4px_rgb(42_98_166/0.5)]',
  },
};

const TILE_SIZE = {
  sm: { box: 'size-9 rounded-[11px]', icon: 20 },
  md: { box: 'size-11 rounded-[13px]', icon: 24 },
  lg: { box: 'size-14 rounded-[16px]', icon: 30 },
} as const;

/**
 * Glossy gradient tile with a white duotone icon (decorative, hidden from
 * screen readers): brand gradient, a soft top highlight and a tinted shadow.
 */
export function IconTile({ icon: Icon, tone, size = 'md', className = 'grid' }: { icon: PhosphorIcon; tone: Tone; size?: keyof typeof TILE_SIZE; className?: string }) {
  const s = TILE_SIZE[size];
  return (
    <span
      aria-hidden="true"
      className={`relative shrink-0 place-items-center overflow-hidden text-white ring-1 ring-white/20 ring-inset ${className} ${s.box} ${TONE[tone].tile}`}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/35 to-white/0" />
      <Icon size={s.icon} weight="duotone" className="relative drop-shadow-[0_1px_1px_rgb(0_0_0/0.18)]" />
    </span>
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
    <section aria-labelledby={id} className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface shadow-xs ${className}`}>
      <div className="flex min-h-13 items-center justify-between gap-3 px-5 pt-4">
        <h2 id={id} className="text-[0.98rem] font-semibold text-ink">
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
    <Link href={href} className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft">
      {children}
    </Link>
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

/** "↑ 12.5%" compared with the previous period. Direction is in text, not only colour. */
export function Trend({ current, previous, note }: { current: number; previous: number; note?: string }) {
  let body: ReactNode;
  if (previous === 0) {
    body = <span className="font-semibold text-ink-muted">{current === 0 ? 'No change' : 'New'}</span>;
  } else {
    const pct = ((current - previous) / previous) * 100;
    const up = pct >= 0;
    const Icon = up ? ArrowUp : ArrowDown;
    body = (
      <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-success' : 'text-danger'}`}>
        <Icon aria-hidden="true" className="size-3.5" />
        <span className="sr-only">{up ? 'Up' : 'Down'} </span>
        {Math.abs(pct).toFixed(1)}%
      </span>
    );
  }
  return (
    <span className="tabular inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
      <span className="whitespace-nowrap">{body}</span>
      {note && <span className="whitespace-nowrap text-ink-muted">{note}</span>}
    </span>
  );
}

/** White KPI card: soft icon circle, label, big number, trend. */
export function KpiCard({
  icon: Icon,
  tone,
  label,
  value,
  current,
  previous,
  note,
}: {
  icon: PhosphorIcon;
  tone: Tone;
  label: string;
  value: ReactNode;
  current: number;
  previous: number;
  note: string;
}) {
  return (
    <div className="@container h-full rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex flex-col items-start gap-3 @[13rem]:flex-row @[13rem]:items-center @[13rem]:gap-4">
        <IconTile icon={Icon} tone={tone} size="lg" />
        <span className="min-w-0">
          <span className="block text-sm leading-snug font-medium text-ink-2">{label}</span>
          <span className="tabular mt-0.5 block text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-ink">{value}</span>
          <span className="mt-1 block">
            <Trend current={current} previous={previous} note={note} />
          </span>
        </span>
      </div>
    </div>
  );
}

/** Small tile used beside the calendar: label, number and an icon. */
export function MiniStat({ icon: Icon, tone, label, value }: { icon: PhosphorIcon; tone: Tone; label: string; value: number }) {
  const t = TONE[tone];
  return (
    <div className={`@container rounded-xl p-3 ${t.soft}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-xs font-medium text-ink-2">{label}</span>
          <span className="tabular mt-1 block text-2xl leading-none font-bold text-ink">{value}</span>
        </span>
        <IconTile icon={Icon} tone={tone} size="sm" className="hidden @[8.5rem]:grid" />
      </div>
    </div>
  );
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Month grid (Monday first) with orders per day; today is circled. */
export function MonthCalendar({
  month,
  days,
  today,
  prevHref,
  nextHref,
}: {
  month: string;
  days: Record<string, number>;
  today: string;
  prevHref: string;
  nextHref?: string;
}) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const title = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(first);
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const nav = 'grid size-8 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken hover:text-ink';
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Link href={prevHref} scroll={false} aria-label="Previous month" className={nav}>
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Link>
        <p className="text-sm font-semibold text-ink" aria-live="polite">
          {title}
        </p>
        {nextHref ? (
          <Link href={nextHref} scroll={false} aria-label="Next month" className={nav}>
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <span className="size-8" />
        )}
      </div>
      <table className="w-full table-fixed text-center text-xs">
        <caption className="sr-only">Orders per day in {title}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="pb-1.5 font-medium text-ink-muted">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <tr key={r}>
              {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
                if (d === null) return <td key={c} />;
                const day = `${month}-${String(d).padStart(2, '0')}`;
                const n = days[day] ?? 0;
                const isToday = day === today;
                return (
                  <td key={c} className="py-0.5">
                    <span
                      title={`${n} orders`}
                      className={`tabular mx-auto grid size-8 place-items-center rounded-full font-semibold ${
                        isToday ? 'bg-primary text-white shadow-sm' : day > today ? 'font-normal text-ink-muted' : n > 0 ? 'text-ink' : 'text-ink-muted'
                      }`}
                    >
                      {d}
                      <span className="sr-only">: {day > today ? 'upcoming' : `${n} orders`}</span>
                    </span>
                    <span aria-hidden="true" className="mt-0.5 flex h-1 justify-center">
                      {n > 0 && !isToday && <span className={`size-1 rounded-full ${n >= 4 ? 'bg-brand-gold' : 'bg-primary/60'}`} />}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Area chart with dots and a y axis. Static SVG; a hidden table carries the numbers. */
export function AreaChart({ points, caption }: { points: { label: string; value: number | null }[]; caption: string }) {
  const W = 300;
  const H = 250;
  const L = 30;
  const R = 10;
  const T = 12;
  const B = 24;
  const known = points.map((p) => p.value ?? 0);
  const top = Math.max(4, Math.ceil(Math.max(...known) / 4) * 4);
  const step = (W - L - R) / Math.max(1, points.length - 1);
  const xy = points.map((p, i) => ({
    x: L + i * step,
    y: p.value === null ? null : T + (1 - p.value / top) * (H - T - B),
  }));
  const drawn = xy.filter((p): p is { x: number; y: number } => p.y !== null);
  let line = '';
  drawn.forEach((p, i) => {
    if (i === 0) line = `M ${p.x} ${p.y}`;
    else {
      const q = drawn[i - 1];
      const mx = (q.x + p.x) / 2;
      line += ` C ${mx} ${q.y}, ${mx} ${p.y}, ${p.x} ${p.y}`;
    }
  });
  const area = drawn.length ? `${line} L ${drawn[drawn.length - 1].x} ${H - B} L ${drawn[0].x} ${H - B} Z` : '';
  const ticks = [0, 0.5, 1].map((f) => ({
    v: Math.round(top * f),
    y: T + (1 - f) * (H - T - B),
  }));

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto max-h-72 w-full" aria-hidden="true">
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d6b70" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0d6b70" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t.v}>
            <line x1={L} x2={W - R} y1={t.y} y2={t.y} stroke="var(--color-line)" strokeDasharray="3 4" />
            <text x={L - 6} y={t.y + 4} textAnchor="end" className="fill-ink-muted text-[11px]">
              {t.v}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="#0d6b70" strokeWidth="2.5" strokeLinecap="round" />
        {drawn.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke="#0d6b70" strokeWidth="2" />
        ))}
        {points.map((p, i) => (
          <text key={p.label} x={xy[i].x} y={H - 6} textAnchor="middle" className="fill-ink-muted text-[11px]">
            {p.label}
          </text>
        ))}
      </svg>
      <figcaption className="sr-only">
        {caption}: {points.map((p) => `${p.label} ${p.value ?? 'not yet'}`).join(', ')}
      </figcaption>
    </figure>
  );
}

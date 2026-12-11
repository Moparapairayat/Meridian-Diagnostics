import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Download,
  FileCheck2,
  FlaskConical,
  Hourglass,
  ShoppingBag,
  TestTubes,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { StatusBadge } from '@/components/staff/StatusBadge';
import { AreaChart, KpiCard, MiniStat, MonthCalendar, Panel, PanelLink, TONE, Trend, type Tone } from '@/components/ui/dashboard';
import { Alert } from '@/components/ui/primitives';
import { ROLE_LABELS, navFor } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';
import { STATUS_LABELS, type OrderStatus } from '@/lib/orders';
import { RANGES, loadDashboard, type RangeDays } from '@/lib/staff/overview';

export const metadata: Metadata = { title: 'Dashboard' };

const EVENT_TEXT: Record<OrderStatus, string> = {
  registered: 'Registered',
  collected: 'Sample collected',
  in_lab: 'Sent to the lab',
  resulted: 'Results imported',
  released: 'Report released',
  downloaded: 'Downloaded by patient',
};

const BRANCH_TONES: Tone[] = ['teal', 'blue', 'coral', 'gold', 'green'];

const fmtNum = new Intl.NumberFormat('en-IN');

function dayLabel(day: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', ...opts }).format(new Date(`${day}T12:00:00+06:00`));
}

function timeOf(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default async function StaffDashboardPage({ searchParams }: PageProps<'/staff'>) {
  const staff = await requireStaff();
  const params = await searchParams;
  const rangeParam = Number(params.range);
  const range: RangeDays = (RANGES as readonly number[]).includes(rangeParam) ? (rangeParam as RangeDays) : 7;
  const d = await loadDashboard(staff.branchId, range, typeof params.m === 'string' ? params.m : undefined);
  const can = (href: string) => navFor(staff.role).some((t) => t.href === href);

  const href = (q: { range?: number; m?: string }) => {
    const sp = new URLSearchParams();
    const r = q.range ?? range;
    if (r !== 7) sp.set('range', String(r));
    const m = q.m ?? (d.month !== d.today.slice(0, 7) ? d.month : undefined);
    if (m && m !== d.today.slice(0, 7)) sp.set('m', m);
    const s = sp.toString();
    return s ? `/staff?${s}` : '/staff';
  };
  const vs = `vs last ${range} days`;
  const pending = d.byStatus.registered + d.byStatus.collected + d.byStatus.in_lab + d.byStatus.resulted;
  const weekTotal = d.week.reduce((s, w) => s + (w.orders ?? 0), 0);
  const branchTotal = d.branches.reduce((s, b) => s + b.current, 0);

  const totals: { icon: LucideIcon; label: string; value: number; note?: string }[] = [
    { icon: Users, label: 'Total patients', value: d.totals.patients, note: 'All five branches' },
    { icon: ShoppingBag, label: 'Total orders', value: d.totals.orders },
    { icon: FileCheck2, label: 'Reports delivered', value: d.totals.delivered, note: d.totals.orders ? `${Math.round((d.totals.delivered / d.totals.orders) * 100)}% of orders` : undefined },
    { icon: Download, label: 'Portal downloads', value: d.totals.downloads, note: d.totals.delivered ? `${Math.round((d.totals.downloads / d.totals.delivered) * 100)}% of reports` : undefined },
    { icon: UsersRound, label: 'Active staff', value: d.totals.staff },
    { icon: TestTubes, label: 'Tests offered', value: d.totals.tests },
  ];

  return (
    <div className="space-y-5">
      {params.password === 'updated' && <Alert tone="success">Your new password has been saved.</Alert>}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.6rem] leading-tight font-bold tracking-[-0.015em] text-ink">Dashboard</h1>
          <p className="text-sm text-ink-muted">
            {ROLE_LABELS[staff.role]} · {staff.branchName} branch · all five branches shown
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Period" className="flex rounded-full bg-sunken p-1">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={href({ range: r })}
                scroll={false}
                aria-current={r === range ? 'true' : undefined}
                className={`grid min-h-8 place-items-center rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  r === range ? 'bg-surface text-primary shadow-xs' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {r} days
              </Link>
            ))}
          </nav>
          <span className="tabular inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-ink-2">
            <CalendarDays aria-hidden="true" className="size-4 text-primary" />
            {dayLabel(d.from, { day: 'numeric', month: 'short' })} – {dayLabel(d.today, { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </header>

      {/* KPI cards */}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={`Last ${range} days`}>
        <li>
          <KpiCard icon={UserPlus} tone="teal" label="New patients" value={fmtNum.format(d.kpi.patients.current)} {...d.kpi.patients} note={vs} />
        </li>
        <li>
          <KpiCard icon={ClipboardList} tone="gold" label="Orders" value={fmtNum.format(d.kpi.orders.current)} {...d.kpi.orders} note={vs} />
        </li>
        <li>
          <KpiCard icon={FileCheck2} tone="green" label="Reports released" value={fmtNum.format(d.kpi.released.current)} {...d.kpi.released} note={vs} />
        </li>
        <li>
          <KpiCard icon={Download} tone="coral" label="Portal downloads" value={fmtNum.format(d.kpi.downloaded.current)} {...d.kpi.downloaded} note={vs} />
        </li>
      </ul>

      {/* Calendar · activity chart · top tests */}
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <Panel id="orders-overview-h" title="Orders overview" className="lg:col-span-2 xl:col-span-1">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_10rem] xl:grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_9.5rem]">
            <MonthCalendar
              month={d.month}
              days={d.monthDays}
              today={d.today}
              prevHref={href({ m: shiftMonth(d.month, -1) })}
              nextHref={d.month < d.today.slice(0, 7) ? href({ m: shiftMonth(d.month, 1) }) : undefined}
            />
            <div className="grid content-start gap-3 xl:grid-cols-3 2xl:grid-cols-1">
              <MiniStat icon={ClipboardList} tone="teal" label="Today's orders" value={d.ordersToday} />
              <MiniStat icon={CircleCheck} tone="green" label="Released today" value={d.releasedToday} />
              <MiniStat icon={Hourglass} tone="gold" label="In progress" value={pending} />
              {can('/staff/search') && (
                <Link href="/staff/search" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline hover:underline-offset-4 xl:col-span-3 2xl:col-span-1">
                  Find a patient
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </Panel>

        <Panel id="activity-h" title="Order activity" action={<span className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-ink-2">This week</span>}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="tabular text-[1.6rem] leading-none font-bold text-ink">
              {weekTotal}
              <span className="ml-1.5 text-sm font-medium text-ink-muted">orders</span>
            </p>
            <Trend current={weekTotal} previous={d.weekPrevTotal} note="vs same days last week" />
          </div>
          <div className="mt-3">
            <AreaChart caption="Orders per day this week" points={d.week.map((w) => ({ label: dayLabel(w.day, { weekday: 'short' }), value: w.orders }))} />
          </div>
        </Panel>

        <Panel id="tests-h" title="Top tests" action={<span className="text-xs text-ink-muted">Last {range} days</span>}>
          {d.topTests.length ? (
            <ol className="space-y-2.5">
              {d.topTests.map((t, i) => {
                const tone = TONE[(['teal', 'gold', 'coral', 'blue'] as Tone[])[i]];
                return (
                  <li key={t.code} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone.soft} ${tone.ink}`}>
                      <FlaskConical aria-hidden="true" className="size-[1.1rem]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 block text-sm leading-snug font-semibold text-ink">{t.name}</span>
                      <span className="block font-mono text-xs text-ink-muted">{t.code}</span>
                    </span>
                    <span className="tabular text-right">
                      <span className="block text-base font-bold text-ink">{t.count}</span>
                      <span className="block text-[0.7rem] text-ink-muted">ordered</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">No tests ordered in this period.</p>
          )}
        </Panel>
      </div>

      {/* Branch summary · today's activity */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel id="branches-h" title="Branch summary" action={<span className="text-xs text-ink-muted">Orders, last {range} days</span>}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {d.branches.map((b, i) => {
              const tone = TONE[BRANCH_TONES[i % BRANCH_TONES.length]];
              return (
                <li key={b.code} className={`rounded-2xl border p-4 ${b.mine ? 'border-primary/50 bg-primary-soft/40' : 'border-line'}`}>
                  <span className={`grid size-10 place-items-center rounded-full ${tone.soft} ${tone.ink}`}>
                    <Building2 aria-hidden="true" className="size-[1.1rem]" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    {b.name}
                    {b.mine && <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.5 align-middle text-[0.65rem] font-bold text-white">You</span>}
                  </p>
                  <p className="tabular mt-1 text-2xl font-bold text-ink">{b.current}</p>
                  <p className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-xs text-ink-muted">
                    Orders
                    <Trend current={b.current} previous={b.previous} />
                  </p>
                </li>
              );
            })}
          </ul>
          {branchTotal > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-ink">Share of orders</p>
              <div aria-hidden="true" className="mt-2 flex h-3 overflow-hidden rounded-full bg-sunken">
                {d.branches.map((b, i) => (
                  <span
                    key={b.code}
                    className="h-full border-r-2 border-surface last:border-r-0"
                    style={{ width: `${(b.current / branchTotal) * 100}%`, background: TONE[BRANCH_TONES[i % BRANCH_TONES.length]].solid }}
                  />
                ))}
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
                {d.branches.map((b, i) => (
                  <li key={b.code} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: TONE[BRANCH_TONES[i % BRANCH_TONES.length]].solid }} />
                    {b.name} <span className="tabular font-semibold text-ink">{Math.round((b.current / branchTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>

        <Panel id="today-h" title="Today's activity" action={can('/staff/search') ? <PanelLink href="/staff/search">Find</PanelLink> : undefined}>
          {d.activity.length ? (
            <ol className="relative space-y-1 before:absolute before:top-2 before:bottom-2 before:left-[3.6rem] before:w-px before:bg-line">
              {d.activity.map((e) => (
                <li key={`${e.orderId}-${e.kind}`} className="relative grid grid-cols-[3rem_1fr] items-start gap-4 py-1.5">
                  <span className="tabular pt-0.5 text-xs font-semibold text-ink-2">{timeOf(e.at)}</span>
                  <span className="flex min-w-0 items-start justify-between gap-2">
                    <span className="min-w-0">
                      {e.patientId ? (
                        <Link href={`/staff/patients/${e.patientId}`} className="block truncate text-sm font-semibold text-ink hover:text-primary hover:underline hover:underline-offset-4">
                          {e.patientName}
                        </Link>
                      ) : (
                        <span className="block truncate text-sm font-semibold text-ink">{e.orderNo}</span>
                      )}
                      <span className="block truncate text-xs text-ink-muted">
                        {EVENT_TEXT[e.kind]} · {e.branchCode}
                      </span>
                    </span>
                    <span className="shrink-0">
                      <StatusBadge status={e.kind} />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">Nothing has happened yet today.</p>
          )}
          <p className="mt-3 text-xs text-ink-muted">{STATUS_LABELS.registered} to {STATUS_LABELS.downloaded.toLowerCase()}, newest first.</p>
        </Panel>
      </div>

      {/* Totals strip */}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-2xl bg-primary-soft/70 p-5 ring-1 ring-[#cfe3e1] sm:grid-cols-3 xl:grid-cols-6" aria-label="All-time totals">
        {totals.map((t) => (
          <li key={t.label} className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-primary shadow-xs">
              <t.icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-primary-ink">{t.label}</span>
              <span className="tabular block text-lg leading-tight font-bold text-ink">{fmtNum.format(t.value)}</span>
              {t.note && <span className="block truncate text-[0.7rem] text-ink-2">{t.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

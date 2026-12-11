import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronRight, FileCheck2, FlaskConical, Search, TestTubeDiagonal, UserPlus } from 'lucide-react';
import { OrderWave } from '@/components/staff/OrderWave';
import { BranchBadge, StatusBadge } from '@/components/staff/StatusBadge';
import { BarRow, Donut, GradientStat, Panel, PanelLink, WeekStrip, type DonutSlice } from '@/components/ui/dashboard';
import { Alert, LinkButton } from '@/components/ui/primitives';
import { ROLE_LABELS, navFor, type StaffRole } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';
import { formatDhakaDateTime } from '@/lib/format';
import { ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from '@/lib/orders';
import { loadOverview, type OrderRow } from '@/lib/staff/overview';

export const metadata: Metadata = { title: 'Overview' };

const STATUS_COLOR: Record<OrderStatus, string> = {
  registered: '#b8703f',
  collected: '#3b78b0',
  in_lab: '#e8b038',
  resulted: '#c2410c',
  released: '#2f8a5b',
  downloaded: '#0d6b70',
};

const MAIN_ACTION: Partial<Record<StaffRole, { href: string; label: string }>> = {
  receptionist: { href: '/staff/register', label: 'Register patient' },
  sample_collector: { href: '/staff/collection', label: 'Open collection' },
  lab_technician: { href: '/staff/lab', label: 'Open lab worklist' },
  pathologist: { href: '/staff/review', label: 'Start reviewing' },
};

const QUEUE: Record<StaffRole, { title: string; href?: string; empty: string }> = {
  receptionist: { title: 'Waiting for collection at your branch', empty: 'No orders are waiting for collection.' },
  sample_collector: { title: 'Next to collect', href: '/staff/collection', empty: 'Nothing to collect right now.' },
  lab_technician: { title: 'Next in the lab', href: '/staff/lab', empty: 'No samples are waiting in the lab.' },
  pathologist: { title: 'Next to review', href: '/staff/review', empty: 'No results are waiting for review.' },
  manager: { title: 'Awaiting pathologist sign-off', empty: 'Nothing is waiting for sign-off.' },
};

const DAY_MS = 86_400_000;

/** Monday to Sunday of the current Dhaka week, with order counts (future days: null). */
function thisWeek(daily: { day: string; orders: number }[]) {
  const today = daily[daily.length - 1].day;
  const noon = new Date(`${today}T12:00:00+06:00`).getTime();
  const mondayOffset = (new Date(noon).getUTCDay() + 6) % 7;
  const counts = new Map(daily.map((d) => [d.day, d.orders]));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date(noon + (i - mondayOffset) * DAY_MS));
    return { day, orders: day > today ? null : (counts.get(day) ?? 0), today: day === today };
  });
}

function monthTitle(day: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', month: 'long', year: 'numeric' }).format(new Date(`${day}T12:00:00+06:00`));
}

function QueueItem({ row }: { row: OrderRow }) {
  const tests = row.order_items.map((i) => i.test_code).join(', ');
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-ink">
        <TestTubeDiagonal aria-hidden="true" className="size-[1.1rem]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{row.patients?.full_name ?? row.order_no}</span>
        <span className="block truncate text-xs text-ink-muted">
          <span className="font-mono">{row.order_no}</span> · {tests}
        </span>
        <span className="block text-xs text-ink-muted">
          {row.branches?.code} · {formatDhakaDateTime(row.created_at)}
        </span>
      </span>
      {row.patients && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  return (
    <li>
      {row.patients ? (
        <Link href={`/staff/patients/${row.patients.id}`} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-canvas">
          {body}
        </Link>
      ) : (
        <div className="flex items-center gap-3 px-2 py-2.5">{body}</div>
      )}
    </li>
  );
}

export default async function StaffHomePage({ searchParams }: PageProps<'/staff'>) {
  const staff = await requireStaff();
  const params = await searchParams;
  const o = await loadOverview(staff.branchId, staff.role);
  const tasks = navFor(staff.role);
  const can = (href: string) => tasks.some((t) => t.href === href);
  const main = MAIN_ACTION[staff.role];
  const queue = QUEUE[staff.role];

  const total = ORDER_STATUSES.reduce((s, k) => s + o.byStatus[k], 0);
  const reported = o.byStatus.released + o.byStatus.downloaded;
  const slices: DonutSlice[] = ORDER_STATUSES.map((s) => ({ label: STATUS_LABELS[s], value: o.byStatus[s], color: STATUS_COLOR[s] }));
  const fortnight = o.daily.reduce((s, d) => s + d.orders, 0);
  const branchMax = Math.max(1, ...o.branchesToday.map((b) => b.orders));
  const week = thisWeek(o.daily);

  return (
    <div className="space-y-6">
      {params.password === 'updated' && <Alert tone="success">Your new password has been saved.</Alert>}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.55rem] leading-tight font-semibold tracking-[-0.015em] text-ink">Overview</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            {ROLE_LABELS[staff.role]} · {staff.branchName} branch. Live view across all five branches; everything you open is recorded.
          </p>
        </div>
        {main && (
          <LinkButton href={main.href} size="lg" className="rounded-full">
            {main.label}
            <ArrowRight aria-hidden="true" />
          </LinkButton>
        )}
      </header>

      {/* Stat tiles */}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <li>
          <GradientStat
            icon={UserPlus}
            tone="teal"
            label="Registered today"
            value={o.patientsToday}
            chip={o.patientsTodayBranch}
            caption="At your branch"
            href={can('/staff/register') ? '/staff/register' : undefined}
          />
        </li>
        <li>
          <GradientStat
            icon={TestTubeDiagonal}
            tone="gold"
            label="Waiting for collection"
            value={o.byStatus.registered}
            chip={o.byStatus.collected}
            caption="Ready for the lab"
            href={can('/staff/collection') ? '/staff/collection' : undefined}
          />
        </li>
        <li>
          <GradientStat
            icon={FlaskConical}
            tone="coral"
            label="Samples in the lab"
            value={o.byStatus.in_lab}
            chip={o.byStatus.resulted}
            caption="Awaiting review"
            href={can('/staff/lab') ? '/staff/lab' : can('/staff/review') ? '/staff/review' : undefined}
          />
        </li>
        <li>
          <GradientStat
            icon={FileCheck2}
            tone="deep"
            label="Reports released today"
            value={o.releasedToday}
            chip={o.downloadedToday}
            caption="Downloaded today"
          />
        </li>
      </ul>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Panel
              id="activity-h"
              title="Order activity"
              action={
                <span className="tabular rounded-full border border-line px-3 py-1 text-xs font-medium text-ink-2">
                  Last 14 days · {fortnight}
                </span>
              }
            >
              <OrderWave data={o.daily} />
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Today', value: o.daily[o.daily.length - 1].orders },
                  { label: 'Daily average', value: (fortnight / o.daily.length).toFixed(1) },
                  { label: 'Busiest day', value: Math.max(...o.daily.map((d) => d.orders)) },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-canvas px-2 py-2.5 ring-1 ring-line">
                    <dt className="text-xs text-ink-muted">{s.label}</dt>
                    <dd className="tabular mt-0.5 text-lg font-bold text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <Panel id="pipeline-h" title="Order pipeline" action={<span className="tabular text-xs text-ink-muted">{total} orders</span>}>
              <Donut slices={slices} centre={total ? `${Math.round((reported / total) * 100)}%` : '–'} centreLabel="reported" />
            </Panel>
          </div>

          <Panel
            id="latest-h"
            title="Latest orders"
            action={can('/staff/search') ? <PanelLink href="/staff/search">See all</PanelLink> : undefined}
            bodyClass="pb-2"
          >
            {can('/staff/search') && (
              <div className="flex flex-wrap gap-3 px-5 pb-4">
                <Link
                  href="/staff/search"
                  className="hidden min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-canvas px-4 text-sm text-ink-muted transition-colors hover:border-line-strong sm:flex"
                >
                  <Search aria-hidden="true" className="size-4" />
                  Search patients by ID, phone or name
                </Link>
                <LinkButton href="/staff/search" size="md">
                  <Search aria-hidden="true" />
                  Find a patient
                </LinkButton>
              </div>
            )}
            {/* Table on wider screens */}
            <div className="hidden overflow-x-auto px-5 md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">The six most recent orders across all branches</caption>
                <thead>
                  <tr className="bg-sunken text-xs text-ink-2">
                    <th scope="col" className="rounded-l-lg px-4 py-3 font-semibold">Patient and order</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Branch</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Tests</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                    <th scope="col" className="rounded-r-lg px-4 py-3 text-right font-semibold">Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {o.latest.map((row) => {
                    const [date, time] = formatDhakaDateTime(row.created_at).split(', ');
                    return (
                      <tr key={row.id} className="border-b border-line/70 transition-colors last:border-0 hover:bg-primary-soft/50">
                        <td className="px-4 py-3">
                          {row.patients && (
                            <Link
                              href={`/staff/patients/${row.patients.id}`}
                              className="block font-medium whitespace-nowrap text-ink hover:text-primary hover:underline hover:underline-offset-4"
                            >
                              {row.patients.full_name}
                            </Link>
                          )}
                          <span className="tabular block font-mono text-xs whitespace-nowrap text-ink-muted">{row.order_no}</span>
                        </td>
                        <td className="px-3 py-3">{row.branches && <BranchBadge name={row.branches.name} code={row.branches.code} />}</td>
                        <td className="px-3 py-3 font-mono text-xs text-ink-2">{row.order_items.map((i) => i.test_code).join(', ')}</td>
                        <td className="px-3 py-3">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="tabular px-4 py-3 text-right whitespace-nowrap">
                          <span className="block font-medium text-ink">{time}</span>
                          <span className="block text-xs text-ink-muted">{date}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Stacked list on phones */}
            <ul className="divide-y divide-line md:hidden">
              {o.latest.map((row) => (
                <li key={row.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      {row.patients && (
                        <Link href={`/staff/patients/${row.patients.id}`} className="block truncate font-medium text-ink">
                          {row.patients.full_name}
                        </Link>
                      )}
                      <span className="tabular block font-mono text-xs text-ink-muted">{row.order_no}</span>
                    </span>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {row.branches?.name} · {row.order_items.map((i) => i.test_code).join(', ')} · {formatDhakaDateTime(row.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-5">
          <Panel id="week-h" title={monthTitle(week.find((d) => d.today)?.day ?? o.daily[o.daily.length - 1].day)} action={<span className="text-xs text-ink-muted">Orders per day</span>}>
            <WeekStrip days={week} />
            <div className="mt-6 flex items-center justify-between gap-3">
              <h3 className="text-[0.95rem] font-semibold text-ink">{queue.title}</h3>
              {queue.href && can(queue.href) && <PanelLink href={queue.href}>See all</PanelLink>}
            </div>
            {o.queue.length > 0 ? (
              <ul className="-mx-2 mt-1 divide-y divide-line/70">
                {o.queue.map((row) => (
                  <QueueItem key={row.id} row={row} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">{queue.empty}</p>
            )}
          </Panel>

          <Panel id="branches-h" title="Orders today by branch" action={<span className="tabular text-xs text-ink-muted">{o.ordersToday} in total</span>}>
            <ul className="space-y-3.5">
              {o.branchesToday.map((b) => (
                <BarRow key={b.code} label={b.name} value={b.orders} max={branchMax} accent={b.code === staff.branchCode ? 'teal' : 'amber'} />
              ))}
            </ul>
            <p className="mt-4 text-xs text-ink-muted">Your branch is shown in teal.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

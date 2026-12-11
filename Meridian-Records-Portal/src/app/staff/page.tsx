import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  FileCheck2,
  FlaskConical,
  ScrollText,
  Search,
  Stethoscope,
  TestTubeDiagonal,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { BranchBadge, StatusBadge } from '@/components/staff/StatusBadge';
import { BarRow, Panel, PanelLink, StatCard, type Accent } from '@/components/ui/dashboard';
import { Alert, LinkButton } from '@/components/ui/primitives';
import { ROLE_LABELS, navFor, type StaffRole } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';
import { formatDhakaDateTime } from '@/lib/format';
import { STATUS_LABELS } from '@/lib/orders';
import { loadOverview } from '@/lib/staff/overview';

export const metadata: Metadata = { title: 'Overview' };

const ICONS: Record<string, LucideIcon> = {
  '/staff/register': UserPlus,
  '/staff/search': Search,
  '/staff/collection': TestTubeDiagonal,
  '/staff/lab': FlaskConical,
  '/staff/review': Stethoscope,
  '/staff/knowledge': BookOpen,
  '/staff/dashboard': ChartColumn,
  '/staff/audit': ScrollText,
};

const PIPELINE_ACCENT: Record<string, Accent> = {
  registered: 'clay',
  collected: 'blue',
  in_lab: 'amber',
  resulted: 'rose',
  released: 'green',
  downloaded: 'teal',
};

function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: 'numeric', hour12: false }).format(new Date()));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function shortName(full: string): string {
  return full.startsWith('Dr') ? full.split(' ').slice(0, 2).join(' ') : full.split(' ')[0];
}

const MAIN_ACTION: Partial<Record<StaffRole, { href: string; label: string }>> = {
  receptionist: { href: '/staff/register', label: 'Register patient' },
  sample_collector: { href: '/staff/collection', label: 'Open collection' },
  lab_technician: { href: '/staff/lab', label: 'Open lab worklist' },
  pathologist: { href: '/staff/review', label: 'Start reviewing' },
};

export default async function StaffHomePage({ searchParams }: PageProps<'/staff'>) {
  const staff = await requireStaff();
  const params = await searchParams;
  const o = await loadOverview(staff.branchId);
  const tasks = navFor(staff.role);
  const main = MAIN_ACTION[staff.role];

  const pipelineMax = Math.max(1, ...Object.values(o.byStatus));
  const branchMax = Math.max(1, ...o.branchesToday.map((b) => b.orders));
  const taskCount: Record<string, number> = {
    '/staff/collection': o.byStatus.registered + o.byStatus.collected,
    '/staff/lab': o.byStatus.in_lab,
    '/staff/review': o.byStatus.resulted,
  };

  return (
    <div className="space-y-6">
      {params.password === 'updated' && <Alert tone="success">Your new password has been saved.</Alert>}

      <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-primary uppercase">
            {ROLE_LABELS[staff.role]} · {staff.branchName} branch
          </p>
          <h1 className="mt-1.5 font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.015em] text-ink sm:text-[2.15rem]">
            {greeting()}, {shortName(staff.fullName)}.
          </h1>
          <p className="mt-1 text-ink-muted">Live view across all five branches. Everything you open is recorded in the audit log.</p>
        </div>
        {main && (
          <LinkButton href={main.href} size="lg">
            {main.label}
            <ArrowRight aria-hidden="true" />
          </LinkButton>
        )}
      </header>

      {/* Stat tiles */}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <li>
          <StatCard
            icon={UserPlus}
            accent="teal"
            value={o.patientsToday}
            label="Registered today"
            note={
              <>
                <strong className="font-semibold text-primary-ink">{o.patientsTodayBranch}</strong> at your branch
              </>
            }
          />
        </li>
        <li>
          <StatCard
            icon={TestTubeDiagonal}
            accent="amber"
            value={o.byStatus.registered}
            label="Waiting for collection"
            note={
              <>
                <strong className="font-semibold text-warning-fg">{o.byStatus.collected}</strong> collected, ready for the lab
              </>
            }
          />
        </li>
        <li>
          <StatCard
            icon={FlaskConical}
            accent="blue"
            value={o.byStatus.in_lab}
            label="Samples in the lab"
            note={
              <>
                <strong className="font-semibold text-info">{o.byStatus.resulted}</strong> waiting for pathologist review
              </>
            }
          />
        </li>
        <li>
          <StatCard
            icon={FileCheck2}
            accent="green"
            value={o.releasedToday}
            label="Reports released today"
            note={
              <>
                <strong className="font-semibold text-success">{o.downloadedToday}</strong> downloaded by patients today
              </>
            }
          />
        </li>
      </ul>

      {/* Middle row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel id="pipeline-h" title="Order pipeline" action={<span className="text-xs text-ink-muted">All orders by status</span>}>
          <ul className="space-y-3.5">
            {(Object.keys(o.byStatus) as (keyof typeof o.byStatus)[]).map((s) => (
              <BarRow key={s} label={STATUS_LABELS[s]} value={o.byStatus[s]} max={pipelineMax} accent={PIPELINE_ACCENT[s]} />
            ))}
          </ul>
        </Panel>

        <Panel id="branches-h" title="Orders today by branch" action={<span className="tabular text-xs text-ink-muted">{o.ordersToday} in total</span>}>
          <ul className="space-y-3.5">
            {o.branchesToday.map((b) => (
              <BarRow key={b.code} label={b.name} value={b.orders} max={branchMax} accent={b.code === staff.branchCode ? 'teal' : 'amber'} />
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-muted">Your branch is highlighted in teal.</p>
        </Panel>

        <Panel id="tasks-h" title="Your tasks" bodyClass="px-3 pb-3 pt-1">
          <ul>
            {tasks.map((task) => {
              const Icon = ICONS[task.href] ?? ArrowRight;
              const count = taskCount[task.href];
              return (
                <li key={task.href}>
                  <Link href={task.href} className="group flex min-h-14 items-center gap-3 rounded-md px-2.5 py-2 transition-colors hover:bg-canvas">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                      <Icon aria-hidden="true" className="size-[1.1rem]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{task.label}</span>
                      <span className="block truncate text-xs text-ink-muted">{task.description}</span>
                    </span>
                    {count !== undefined && (
                      <span className="tabular rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold text-ink-2">{count}</span>
                    )}
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      {/* Latest orders */}
      <Panel
        id="latest-h"
        title="Latest orders"
        action={tasks.some((t) => t.href === '/staff/search') ? <PanelLink href="/staff/search">Find a patient</PanelLink> : undefined}
        bodyClass="pb-2"
      >
        {/* Table on wider screens */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">The seven most recent orders across all branches</caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th scope="col" className="px-5 py-3 font-medium">Order</th>
                <th scope="col" className="px-3 py-3 font-medium">Patient</th>
                <th scope="col" className="px-3 py-3 font-medium">Branch</th>
                <th scope="col" className="px-3 py-3 font-medium">Tests</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Registered</th>
              </tr>
            </thead>
            <tbody>
              {o.latest.map((row) => (
                <tr key={row.id} className="border-b border-line/70 last:border-0 hover:bg-[#fcfbf9]">
                  <td className="tabular px-5 py-3.5 font-mono text-xs text-ink-2">{row.order_no}</td>
                  <td className="px-3 py-3.5">
                    {row.patients && (
                      <Link href={`/staff/patients/${row.patients.id}`} className="font-medium text-ink hover:text-primary hover:underline hover:underline-offset-4">
                        {row.patients.full_name}
                      </Link>
                    )}
                  </td>
                  <td className="px-3 py-3.5">{row.branches && <BranchBadge name={row.branches.name} code={row.branches.code} />}</td>
                  <td className="px-3 py-3.5 font-mono text-xs text-ink-2">{row.order_items.map((i) => i.test_code).join(', ')}</td>
                  <td className="px-3 py-3.5">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="tabular px-5 py-3.5 text-right text-ink-muted">{formatDhakaDateTime(row.created_at)}</td>
                </tr>
              ))}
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
  );
}

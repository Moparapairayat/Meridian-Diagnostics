import Link from 'next/link';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { ArrowsClockwise, ClockCountdown, DownloadSimple, PencilSimpleLine, UserPlus } from '@phosphor-icons/react/dist/ssr';
import { IconTile, type Tone } from '@/components/ui/dashboard';
import { Alert, PageHeader } from '@/components/ui/primitives';
import { KPI_RANGES, barWidth, formatHours, formatPct, splitKpiRows, type KpiRange, type KpiRow } from '@/lib/kpi';

function Tile({ icon, tone, label, value, sub }: { icon: PhosphorIcon; tone: Tone; label: string; value: string; sub: string }) {
  return (
    <div className="@container h-full rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex flex-col items-start gap-3 @[13rem]:flex-row @[13rem]:items-center @[13rem]:gap-4">
        <IconTile icon={icon} tone={tone} size="lg" />
        <span className="min-w-0">
          <span className="block text-sm leading-snug font-medium text-ink-2">{label}</span>
          <span className="tabular mt-0.5 block text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-ink">{value}</span>
          <span className="mt-1 block text-xs text-ink-muted">{sub}</span>
        </span>
      </div>
    </div>
  );
}

function Bar({ value, tone, label }: { value: number | null; tone: 'teal' | 'coral'; label: string }) {
  return (
    <span className="flex min-w-[8.5rem] items-center gap-2">
      <span className="tabular w-12 shrink-0 text-right font-semibold text-ink">{formatPct(value)}</span>
      <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-sunken" title={label}>
        <span className={`block h-full rounded-full ${tone === 'teal' ? 'bg-primary' : 'bg-clay'}`} style={{ width: `${barWidth(value)}%` }} />
      </span>
    </span>
  );
}

const DEFINITIONS: { term: string; text: string }[] = [
  { term: 'Median turnaround', text: 'Middle value of the time from registration to report release, for released orders.' },
  { term: 'Portal delivery', text: 'Share of released reports the patient downloaded from the portal within 7 days.' },
  { term: 'Re-test rate', text: 'Share of orders a pathologist sent back for a re-test at least once.' },
  { term: 'Amended after release', text: 'Released reports later corrected with a new version (reason required).' },
  { term: 'Registered today', text: 'Patients registered today (Asia/Dhaka), counted at their registering branch.' },
];

/**
 * Manager KPI report (SPEC 12): five pilot KPIs from Task 1 for the chain,
 * then one row per branch. Aggregates only, from public.kpi_summary().
 */
export function KpiReport({ rows, range, problem }: { rows: KpiRow[]; range: KpiRange; problem?: 'mfa' | 'missing' | 'error' }) {
  const { total, branches } = splitKpiRows(rows);

  return (
    <div>
      <PageHeader
        eyebrow="Manager"
        title="KPI report"
        description={`Orders registered in the last ${range} days, across all five branches. These are the pilot measures from the improvement plan.`}
        actions={
          <nav aria-label="Period" className="inline-flex rounded-full bg-sunken p-1 ring-1 ring-line">
            {KPI_RANGES.map((r) => (
              <Link
                key={r}
                href={r === 30 ? '/staff/dashboard' : `/staff/dashboard?range=${r}`}
                aria-current={r === range ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                  r === range ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {r} days
              </Link>
            ))}
          </nav>
        }
      />

      {problem === 'mfa' && (
        <Alert tone="warning" title="Verification needed">
          Manager MFA is switched on, so this report needs a session verified with your authenticator app.
        </Alert>
      )}
      {problem === 'missing' && (
        <Alert tone="danger" title="KPI function not installed">
          The database function <code className="font-mono">kpi_summary</code> is missing. Run <code className="font-mono">npx supabase db push</code>, then reload.
        </Alert>
      )}
      {problem === 'error' && <Alert tone="danger">The KPI figures could not be loaded. Refresh the page to try again.</Alert>}

      {total && (
        <>
          <Alert tone="info">Prototype figures from synthetic data.</Alert>

          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <li>
              <Tile icon={ClockCountdown} tone="teal" label="Median turnaround" value={formatHours(total.median_tat_hours)} sub={`${total.released_total} released orders`} />
            </li>
            <li>
              <Tile icon={DownloadSimple} tone="green" label="Portal delivery" value={formatPct(total.portal_delivery_pct)} sub={`${total.delivered_7d} downloaded within 7 days`} />
            </li>
            <li>
              <Tile icon={ArrowsClockwise} tone="coral" label="Re-test rate" value={formatPct(total.retest_pct)} sub={`${total.retest_orders} of ${total.orders_total} orders`} />
            </li>
            <li>
              <Tile icon={PencilSimpleLine} tone="gold" label="Amended after release" value={String(total.amended_orders)} sub={`${formatPct(total.amended_pct)} of released`} />
            </li>
            <li>
              <Tile icon={UserPlus} tone="blue" label="Registered today" value={String(total.registered_today)} sub="All branches, Dhaka time" />
            </li>
          </ul>

          <section aria-labelledby="by-branch" className="mt-8 rounded-2xl border border-line bg-surface shadow-xs">
            <h2 id="by-branch" className="px-5 pt-4 text-[0.98rem] font-semibold text-ink">
              By branch
            </h2>
            <div className="overflow-x-auto px-5 pb-4">
              <table className="mt-3 w-full min-w-[44rem] text-left text-sm">
                <caption className="sr-only">KPIs per branch for the last {range} days</caption>
                <thead className="border-b border-line text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">Branch</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Orders</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Median turnaround</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Portal delivery</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Re-test rate</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Amended</th>
                    <th scope="col" className="py-2 text-right font-semibold">Today</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...branches, total].map((b) => {
                    const isTotal = b.branch_id === null;
                    return (
                      <tr key={b.branch_code} className={isTotal ? 'bg-canvas font-semibold' : ''}>
                        <th scope="row" className="py-2.5 pr-3 font-semibold text-ink">
                          {b.branch_name} <span className="font-mono text-xs font-normal text-ink-muted">{isTotal ? '' : b.branch_code}</span>
                        </th>
                        <td className="tabular py-2.5 pr-3 text-right">{b.orders_total}</td>
                        <td className="tabular py-2.5 pr-3 text-right">{formatHours(b.median_tat_hours)}</td>
                        <td className="py-2.5 pr-3">
                          <Bar value={b.portal_delivery_pct} tone="teal" label="Portal delivery" />
                        </td>
                        <td className="py-2.5 pr-3">
                          <Bar value={b.retest_pct} tone="coral" label="Re-test rate" />
                        </td>
                        <td className="tabular py-2.5 pr-3 text-right">{b.amended_orders}</td>
                        <td className="tabular py-2.5 text-right">{b.registered_today}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="kpi-defs" className="mt-8">
            <h2 id="kpi-defs" className="mb-3 text-[0.8rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
              How each figure is worked out
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEFINITIONS.map((d) => (
                <div key={d.term} className="rounded-xl border border-line bg-surface p-4">
                  <dt className="text-sm font-semibold text-ink">{d.term}</dt>
                  <dd className="mt-1 text-sm text-ink-muted">{d.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}

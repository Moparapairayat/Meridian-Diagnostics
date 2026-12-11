import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/staff/ActionForm';
import { OrderCard, WORKLIST_SELECT } from '@/components/staff/OrderCard';
import { ResultsTable } from '@/components/staff/ResultsTable';
import { OrderHeader } from '@/components/staff/OrderHeader';
import { CountPill } from '@/components/ui/dashboard';
import { EmptyState, PageHeader } from '@/components/ui/primitives';
import { FileText, Stethoscope } from 'lucide-react';
import { Notice } from '@/components/ui/Notice';
import { secondaryButtonClass } from '@/components/ui/styles';
import { logStaffRead } from '@/lib/audit';
import { requireRole } from '@/lib/auth/staff';
import { UUID_RE, formatDhakaDateTime } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { amendReport, releaseReport, requestRetest } from './actions';

export const metadata: Metadata = { title: 'Review' };

function Tabs({ active }: { active: 'review' | 'released' }) {
  const tab = (key: 'review' | 'released', label: string, href: string) => (
    <Link
      href={href}
      aria-current={active === key ? 'page' : undefined}
      className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-semibold transition-colors ${
        active === key ? 'bg-surface text-ink shadow-xs ring-1 ring-line' : 'text-ink-muted hover:text-ink'
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Review lists" className="mb-6 inline-flex gap-1 rounded-lg bg-sunken p-1">
      {tab('review', 'To review', '/staff/review')}
      {tab('released', 'Released', '/staff/review?tab=released')}
    </nav>
  );
}

export default async function ReviewPage({ searchParams }: PageProps<'/staff/review'>) {
  await requireRole('pathologist');
  const { order, tab } = await searchParams;
  if (typeof order === 'string' && UUID_RE.test(order)) return <ReviewOrder orderId={order} />;

  const supabase = await createClient();
  if (tab === 'released') {
    const { data: released } = await supabase
      .from('orders')
      .select(`${WORKLIST_SELECT}, released_at, reports(id, version, status, signed_at)`)
      .in('status', ['released', 'downloaded'])
      .order('released_at', { ascending: false })
      .limit(40);

    return (
      <div>
        <PageHeader eyebrow="Pathology" title="Pathologist review" description="Released reports. Amend issues a new signed version with a reason; the old one is superseded." />
        <Tabs active="released" />
        <ul className="space-y-3">
          {released?.map((o) => {
            const current = o.reports.find((r) => r.status === 'released');
            return (
              <OrderCard key={o.id} order={o}>
                {current && (
                  <>
                    <span className="text-sm text-ink-muted">
                      Report v{current.version} · signed {formatDhakaDateTime(current.signed_at)}
                    </span>
                    <a href={`/staff/reports/${current.id}/pdf`} target="_blank" rel="noopener" className={secondaryButtonClass}>
                      <FileText aria-hidden="true" />
                      View PDF<span className="sr-only"> for {o.order_no}</span>
                    </a>
                    <ActionForm
                      action={amendReport}
                      fields={{ orderId: o.id }}
                      label="Amend"
                      pendingLabel="Issuing new version…"
                      variant="secondary"
                      reasonLabel="Reason for the amendment (required)"
                    />
                  </>
                )}
              </OrderCard>
            );
          })}
        </ul>
      </div>
    );
  }

  const { data: toReview } = await supabase
    .from('orders')
    .select(WORKLIST_SELECT)
    .eq('status', 'resulted')
    .order('created_at')
    .limit(100);

  return (
    <div>
      <PageHeader
        eyebrow="Pathology"
        title="Pathologist review"
        description="Results waiting for your sign-off. Open an order to e-sign and release, or send it back for a re-test."
        actions={<CountPill n={toReview?.length ?? 0} label="to review" />}
      />
      <Tabs active="review" />
      {!toReview?.length && <EmptyState icon={Stethoscope} title="Nothing waiting for review" description="Results submitted by the lab appear here." />}
      <ul className="space-y-3">
        {toReview?.map((o) => <OrderCard key={o.id} order={o} href={`/staff/review?order=${o.id}`} />)}
      </ul>
    </div>
  );
}

async function ReviewOrder({ orderId }: { orderId: string }) {
  const supabase = await createClient();
  const { data: order } = await supabase
    .from('orders')
    .select(
      'id, order_no, status, created_at, resulted_at, retest_count, retest_reason, branches(name, code), patients(patient_code, full_name, age_years, sex), ' +
        'order_items(id, test_code, test_catalog(name), results(id, analyte, value, unit, ref_low, ref_high, flag, source, correction_reason))',
    )
    .eq('id', orderId)
    .maybeSingle()
    .overrideTypes<ReviewOrderRow, { merge: false }>();
  if (!order) return <Notice tone="error">Order not found.</Notice>;

  const items = [...order.order_items].sort((a, b) => a.test_code.localeCompare(b.test_code));
  const count = items.reduce((n, i) => n + i.results.length, 0);
  const abnormal = items.reduce((n, i) => n + i.results.filter((r) => r.flag !== 'N').length, 0);
  if (count > 0) await logStaffRead(supabase, 'view_results', 'orders', order.id, { results: count });

  return (
    <div className="space-y-6">
      <OrderHeader
        back={{ href: '/staff/review', label: 'Back to review list' }}
        orderNo={order.order_no}
        status={order.status}
        retestCount={order.retest_count}
        retestReason={order.retest_reason}
        patient={order.patients}
        branch={order.branches}
        meta={[
          { label: 'Registered', value: formatDhakaDateTime(order.created_at) },
          { label: 'Resulted', value: order.resulted_at ? formatDhakaDateTime(order.resulted_at) : '—' },
          {
            label: 'Values',
            value: (
              <>
                {count} · <span className={abnormal > 0 ? 'font-semibold text-danger' : ''}>{abnormal} outside range</span>
              </>
            ),
          },
        ]}
      />

      {items.map((item) => (
        <section key={item.id} aria-labelledby={`t-${item.id}`} className="rounded-xl border border-line bg-surface p-5 shadow-xs">
          <h2 id={`t-${item.id}`} className="mb-3 flex items-center gap-2 font-semibold text-ink">
            {item.test_catalog?.name}
            <span className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-2">{item.test_code}</span>
          </h2>
          <ResultsTable caption={`${item.test_code} results`} rows={[...item.results].sort((a, b) => a.analyte.localeCompare(b.analyte))} />
        </section>
      ))}

      {order.status === 'resulted' ? (
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs sm:flex-row sm:items-start">
          <ActionForm
            action={releaseReport}
            fields={{ orderId: order.id }}
            label="E-sign & release"
            pendingLabel="Signing and building PDF…"
            confirmText="I have reviewed these results. Sign electronically and release the report to the patient portal."
          />
          <ActionForm
            action={requestRetest}
            fields={{ orderId: order.id }}
            label="Request re-test"
            pendingLabel="Sending back to lab…"
            variant="secondary"
            reasonLabel="Reason for the re-test (required)"
          />
        </div>
      ) : (
        <OutcomePanel order={order} />
      )}
    </div>
  );
}

/** What happened to an order that has left the review step (shown after an action). */
async function OutcomePanel({ order }: { order: ReviewOrderRow }) {
  if (order.status === 'in_lab') {
    return (
      <Notice tone="info">
        Sent back to the lab for a re-test. Reason: {order.retest_reason}. It will return here when the lab submits new results.
      </Notice>
    );
  }
  const supabase = await createClient();
  const { data: report } = await supabase
    .from('reports')
    .select('id, version, verify_code, signed_at')
    .eq('order_id', order.id)
    .eq('status', 'released')
    .maybeSingle();
  if (!report) return <Notice tone="info">This order is no longer waiting for review (status: {order.status}).</Notice>;

  return (
    <div role="status" className="space-y-3 rounded-xl border-l-4 border-success bg-green-50 p-5">
      <p className="font-semibold text-success">Signed and released to the patient portal</p>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-ink-muted">Report version</dt>
          <dd className="font-semibold text-ink">v{report.version}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Verification code</dt>
          <dd className="font-mono font-semibold text-ink">{report.verify_code}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Signed</dt>
          <dd className="text-ink">{formatDhakaDateTime(report.signed_at)}</dd>
        </div>
      </dl>
      <a href={`/staff/reports/${report.id}/pdf`} target="_blank" rel="noopener" className={secondaryButtonClass}>
        View PDF
      </a>
    </div>
  );
}

interface ReviewOrderRow {
  id: string;
  order_no: string;
  status: string;
  created_at: string;
  resulted_at: string | null;
  retest_count: number;
  retest_reason: string | null;
  branches: { name: string; code: string } | null;
  patients: { patient_code: string; full_name: string; age_years: number; sex: string } | null;
  order_items: {
    id: string;
    test_code: string;
    test_catalog: { name: string } | null;
    results: {
      id: string;
      analyte: string;
      value: number;
      unit: string;
      ref_low: number;
      ref_high: number;
      flag: string;
      source: string;
      correction_reason: string | null;
    }[];
  }[];
}

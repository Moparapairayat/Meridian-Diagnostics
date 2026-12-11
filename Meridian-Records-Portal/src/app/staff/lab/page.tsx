import type { Metadata } from 'next';
import { FlaskConical } from 'lucide-react';
import { ActionForm } from '@/components/staff/ActionForm';
import { OrderHeader } from '@/components/staff/OrderHeader';
import { CountPill } from '@/components/ui/dashboard';
import { EmptyState, PageHeader } from '@/components/ui/primitives';
import { OrderCard, WORKLIST_SELECT } from '@/components/staff/OrderCard';
import { ResultsTable } from '@/components/staff/ResultsTable';
import { Notice } from '@/components/ui/Notice';
import { logStaffRead } from '@/lib/audit';
import { requireRole } from '@/lib/auth/staff';
import { UUID_RE, formatDhakaDateTime } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { importFromAnalyser, submitResults } from './actions';
import { CorrectionForm } from './CorrectionForm';

export const metadata: Metadata = { title: 'Lab worklist' };

export default async function LabPage({ searchParams }: PageProps<'/staff/lab'>) {
  await requireRole('lab_technician');
  const { order: orderParam } = await searchParams;
  const supabase = await createClient();

  if (typeof orderParam === 'string' && UUID_RE.test(orderParam)) {
    return <LabOrder orderId={orderParam} />;
  }

  const { data: orders } = await supabase
    .from('orders')
    .select(WORKLIST_SELECT)
    .eq('status', 'in_lab')
    .order('retest_count', { ascending: false })
    .order('created_at')
    .limit(100);

  return (
    <div>
      <PageHeader
        eyebrow="Central lab · all branches"
        title="Lab worklist"
        description="Samples waiting in the lab. Re-tests are listed first. Open an order to import from the analyser."
        actions={<CountPill n={orders?.length ?? 0} label="in the lab" />}
      />
      {!orders?.length && <EmptyState icon={FlaskConical} title="The lab is clear" description="Samples sent by collectors appear here." />}
      <ul className="space-y-3">
        {orders?.map((order) => <OrderCard key={order.id} order={order} href={`/staff/lab?order=${order.id}`} />)}
      </ul>
    </div>
  );
}

async function LabOrder({ orderId }: { orderId: string }) {
  const supabase = await createClient();
  const { data: order } = await supabase
    .from('orders')
    .select(
      'id, order_no, status, created_at, in_lab_at, retest_count, retest_reason, branches(name, code), patients(patient_code, full_name, age_years, sex), ' +
        'order_items(id, test_code, test_catalog(name, test_analytes(analyte)), results(id, analyte, value, unit, ref_low, ref_high, flag, source, correction_reason))',
    )
    .eq('id', orderId)
    .maybeSingle()
    .overrideTypes<LabOrderRow, { merge: false }>();

  if (!order) {
    return <Notice tone="error">Order not found.</Notice>;
  }

  const items = [...order.order_items].sort((a, b) => a.test_code.localeCompare(b.test_code));
  const expected = items.reduce((n, i) => n + (i.test_catalog?.test_analytes.length ?? 0), 0);
  const imported = items.reduce((n, i) => n + i.results.length, 0);
  const editable = order.status === 'in_lab';
  if (imported > 0) await logStaffRead(supabase, 'view_results', 'orders', order.id, { results: imported });

  return (
    <div className="space-y-6">
      <OrderHeader
        back={{ href: '/staff/lab', label: 'Back to lab worklist' }}
        orderNo={order.order_no}
        status={order.status}
        retestCount={order.retest_count}
        retestReason={order.retest_reason}
        patient={order.patients}
        branch={order.branches}
        meta={[
          { label: 'Registered', value: formatDhakaDateTime(order.created_at) },
          { label: 'In lab since', value: order.in_lab_at ? formatDhakaDateTime(order.in_lab_at) : '—' },
          { label: 'Values imported', value: `${imported} of ${expected}` },
        ]}
      />

      {editable && (
        <ActionForm
          action={importFromAnalyser}
          fields={{ orderId: order.id }}
          label={imported > 0 ? 'Re-import from analyser (simulated)' : 'Import from analyser (simulated)'}
          pendingLabel="Importing…"
          variant={imported > 0 ? 'secondary' : 'primary'}
        />
      )}

      {items.map((item) => (
        <section key={item.id} aria-labelledby={`t-${item.id}`} className="rounded-xl border border-line bg-surface p-5 shadow-xs">
          <h2 id={`t-${item.id}`} className="mb-3 flex items-center gap-2 font-semibold text-ink">
            {item.test_catalog?.name}
            <span className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-2">{item.test_code}</span>
          </h2>
          {item.results.length === 0 ? (
            <p className="rounded-md border border-dashed border-line-strong px-4 py-5 text-center text-sm text-ink-muted">No values yet. Import from the analyser.</p>
          ) : (
            <ResultsTable
              caption={`${item.test_code} results`}
              rows={[...item.results].sort((a, b) => a.analyte.localeCompare(b.analyte))}
              renderAction={editable ? (r) => <CorrectionForm resultId={r.id} analyte={r.analyte} current={r.value} /> : undefined}
            />
          )}
        </section>
      ))}

      {editable && (
        <div className="space-y-2">
          <p className="text-sm text-ink-muted">
            {imported} of {expected} values imported.
          </p>
          <ActionForm
            action={submitResults}
            fields={{ orderId: order.id }}
            label="Submit results"
            pendingLabel="Submitting…"
            confirmText="Send these values to the pathologist for review? They can no longer be changed in the lab."
          />
        </div>
      )}
      {!editable && <Notice tone="success">Results submitted. This order is now with the pathologist.</Notice>}
    </div>
  );
}

interface LabOrderRow {
  id: string;
  order_no: string;
  status: string;
  created_at: string;
  in_lab_at: string | null;
  retest_count: number;
  retest_reason: string | null;
  branches: { name: string; code: string } | null;
  patients: { patient_code: string; full_name: string; age_years: number; sex: string } | null;
  order_items: {
    id: string;
    test_code: string;
    test_catalog: { name: string; test_analytes: { analyte: string }[] } | null;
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

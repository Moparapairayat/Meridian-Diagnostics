import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ClipboardList, FileText, Printer, Receipt } from 'lucide-react';
import { ResultsTable } from '@/components/staff/ResultsTable';
import { BranchBadge, StatusBadge, StatusStepper } from '@/components/staff/StatusBadge';
import { CountPill } from '@/components/ui/dashboard';
import { Badge, EmptyState, SectionTitle } from '@/components/ui/primitives';
import { buttonClass } from '@/components/ui/styles';
import { logStaffRead } from '@/lib/audit';
import { requireStaff } from '@/lib/auth/staff';
import { SEX_LABELS, UUID_RE, formatBdt, formatDhakaDateTime, maskEmail, maskPhone } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { NewOrderForm } from './NewOrderForm';

export const metadata: Metadata = { title: 'Patient record' };


/**
 * Role-based patient record (SPEC 11). What each role sees is enforced by RLS;
 * the page only mirrors it: results for lab/pathologist, invoices for
 * reception/manager, full contact details for reception/manager.
 */
export default async function PatientPage({ params }: PageProps<'/staff/patients/[id]'>) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createClient();
  const { data: patient } = await supabase
    .from('patients')
    .select('id, patient_code, full_name, age_years, sex, phone, email, email_opt_in, preferred_channel, language, created_at, consent_version, branches(name, code)')
    .eq('id', id)
    .maybeSingle();
  if (!patient) notFound();

  const { data: orderRows } = await supabase
    .from('orders')
    .select('id, order_no, status, created_at, released_at, retest_count, branches(name, code), invoices(amount_bdt, paid), reports(id, version, status), order_items(id, test_code, sample_barcode, test_catalog(name))')
    .eq('patient_id', id)
    .order('created_at', { ascending: false });
  const orders = orderRows ?? [];

  const showResults = staff.role === 'lab_technician' || staff.role === 'pathologist';
  const showInvoices = staff.role === 'receptionist' || staff.role === 'manager';
  const showContact = staff.role === 'receptionist' || staff.role === 'manager';
  const canOrder = staff.role === 'receptionist';
  const canPrintLabels = staff.role === 'receptionist' || staff.role === 'sample_collector';

  const itemIds = orders.flatMap((o) => o.order_items.map((i) => i.id));
  const { data: resultRows } =
    showResults && itemIds.length > 0
      ? await supabase
          .from('results')
          .select('id, order_item_id, analyte, value, unit, ref_low, ref_high, flag, source, correction_reason')
          .in('order_item_id', itemIds)
          .order('analyte')
      : { data: [] };
  const results = resultRows ?? [];

  await logStaffRead(supabase, 'view_patient', 'patients', id);
  if (results.length > 0) {
    const ordersWithResults = orders.filter((o) => o.order_items.some((i) => results.some((r) => r.order_item_id === i.id))).length;
    await logStaffRead(supabase, 'view_results', 'patients', id, { orders: ordersWithResults });
  }

  const { data: tests } = canOrder
    ? await supabase.from('test_catalog').select('code, name, specimen, price_bdt').eq('active', true).order('name')
    : { data: [] };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      {/* Profile */}
      <aside aria-labelledby="patient-name" className="animate-fade-up rounded-xl border border-line bg-surface shadow-xs lg:sticky lg:top-24">
        <div className="flex flex-col items-center px-6 pt-7 pb-5 text-center">
          <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-primary-soft font-display text-xl font-semibold text-primary-ink">
            {patientInitials(patient.full_name)}
          </span>
          <h1 id="patient-name" className="mt-4 font-display text-[1.5rem] leading-tight font-semibold text-ink">
            {patient.full_name}
          </h1>
          <p className="tabular mt-1 font-mono text-sm text-primary-ink">{patient.patient_code}</p>
          <div className="mt-3">{patient.branches && <BranchBadge name={patient.branches.name} code={patient.branches.code} />}</div>
        </div>
        <dl className="divide-y divide-line border-t border-line text-sm">
          <Detail term="Age" value={patient.age_years + ' years'} />
          <Detail term="Sex" value={SEX_LABELS[patient.sex] ?? patient.sex} />
          <Detail term="Mobile" value={showContact ? patient.phone : maskPhone(patient.phone)} mono />
          <Detail term="Email" value={patient.email ? (showContact ? patient.email : maskEmail(patient.email)) : '—'} />
          <Detail term="Email updates" value={patient.email_opt_in ? 'Yes' : 'No'} />
          <Detail term="Language" value={patient.language === 'bn' ? 'Bangla' : 'English'} />
          <Detail term="Registered" value={formatDhakaDateTime(patient.created_at)} />
          <Detail term="Consent" value={patient.consent_version} />
        </dl>
      </aside>

      {/* Orders */}
      <div className="min-w-0 space-y-6">
        {canOrder && <NewOrderForm patientId={patient.id} tests={tests ?? []} />}

        <section aria-labelledby="orders-heading">
          <SectionTitle id="orders-heading" aside={<CountPill n={orders.length} label={orders.length === 1 ? 'order' : 'orders'} />}>
            Order history
          </SectionTitle>
          {orders.length === 0 && <EmptyState icon={ClipboardList} title="No orders yet" />}
          <ul className="space-y-4">
            {orders.map((order) => {
              const orderResults = results.filter((r) => order.order_items.some((i) => i.id === r.order_item_id));
              const releasedReports = order.reports.filter((r) => r.status === 'released');
              return (
                <li key={order.id} className="animate-fade-up overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
                    <div>
                      <p className="tabular font-mono text-sm font-semibold text-ink">{order.order_no}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">{formatDhakaDateTime(order.created_at)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {order.branches && <BranchBadge name={order.branches.name} code={order.branches.code} />}
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <StatusStepper status={order.status} retest={order.retest_count} />
                  </div>
                  <ul className="flex flex-wrap gap-2 px-5 pb-4 text-sm">
                    {order.order_items.map((item) => (
                      <li key={item.id} className="rounded-md border border-line bg-canvas px-2.5 py-1.5">
                        <span className="font-semibold text-ink">{item.test_catalog?.name ?? item.test_code}</span>
                        <span className="tabular ml-2 font-mono text-xs text-ink-muted">{item.sample_barcode}</span>
                      </li>
                    ))}
                  </ul>
                  {showResults && orderResults.length > 0 && (
                    <div className="border-t border-line px-5 py-4">
                      <ResultsTable caption={'Results for order ' + order.order_no} rows={orderResults} />
                    </div>
                  )}
                  {(showInvoices || canPrintLabels || (showResults && releasedReports.length > 0)) && (
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-line bg-[#fcfbf9] px-5 py-3">
                      {showInvoices && order.invoices && (
                        <span className="mr-auto inline-flex items-center gap-2 text-sm text-ink-2">
                          <Receipt aria-hidden="true" className="size-4 text-ink-muted" />
                          Invoice <strong className="tabular text-ink">{formatBdt(order.invoices.amount_bdt)}</strong>
                          <Badge tone={order.invoices.paid ? 'success' : 'warning'}>{order.invoices.paid ? 'Paid' : 'Unpaid'}</Badge>
                        </span>
                      )}
                      {showResults &&
                        releasedReports.map((r) => (
                          <a key={r.id} href={'/staff/reports/' + r.id + '/pdf'} target="_blank" rel="noopener" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                            <FileText aria-hidden="true" />
                            View PDF (v{r.version})
                          </a>
                        ))}
                      {canPrintLabels && (
                        <Link href={'/staff/labels/' + order.id} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                          <Printer aria-hidden="true" />
                          Labels
                        </Link>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function patientInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function Detail({ term, value, mono }: { term: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-6 py-3">
      <dt className="text-ink-muted">{term}</dt>
      <dd className={'min-w-0 truncate text-right font-medium text-ink ' + (mono ? 'tabular font-mono' : '')}>{value}</dd>
    </div>
  );
}

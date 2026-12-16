import 'server-only';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPortalSession } from './session';

/** For portal pages: the signed-in patient, or back to /portal. */
export async function requirePatient() {
  const session = await getPortalSession();
  if (!session) redirect('/portal?expired=1');
  const admin = createAdminClient();
  const { data: patient } = await admin
    .from('patients')
    .select('id, patient_code, full_name, language')
    .eq('id', session.patientId)
    .maybeSingle();
  if (!patient) redirect('/portal?expired=1');
  return { ...patient, sessionExpiresAt: session.expiresAt };
}

/**
 * The patient's released/downloaded orders with the current report version,
 * its verify code and the signing pathologist's name.
 * Admin client, so the patient filter here IS the access rule.
 */
export async function patientReports(patientId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('orders')
    .select(
      'id, order_no, status, created_at, released_at, downloaded_at, branches(name), ' +
        'reports(id, version, status, signed_at, signed_by, verify_code), order_items(test_code, test_catalog(name))',
    )
    .eq('patient_id', patientId)
    .in('status', ['released', 'downloaded'])
    .order('released_at', { ascending: false })
    .overrideTypes<PortalOrderRow[], { merge: false }>();

  const orders = (data ?? [])
    .map((o) => ({ ...o, current: o.reports.find((r) => r.status === 'released') ?? null }))
    .filter((o): o is PortalOrderRow & { current: PortalReportRow } => o.current !== null);

  // Names of the signing pathologists (shown as "Signed by"), one query for all.
  const signerIds = [...new Set(orders.map((o) => o.current.signed_by))];
  const { data: signers } = signerIds.length
    ? await admin.from('staff_profiles').select('user_id, full_name').in('user_id', signerIds)
    : { data: [] as { user_id: string; full_name: string }[] };
  const names = new Map((signers ?? []).map((s) => [s.user_id, s.full_name]));

  return orders.map((o) => ({ ...o, signerName: names.get(o.current.signed_by) ?? null }));
}

interface PortalReportRow {
  id: string;
  version: number;
  status: string;
  signed_at: string;
  signed_by: string;
  verify_code: string;
}

interface PortalOrderRow {
  id: string;
  order_no: string;
  status: string;
  created_at: string;
  released_at: string | null;
  downloaded_at: string | null;
  branches: { name: string } | null;
  reports: PortalReportRow[];
  order_items: { test_code: string; test_catalog: { name: string } | null }[];
}

/**
 * The signed-in patient's own record for the read-only "My details" page.
 * Admin client, so the id from the portal session IS the access rule.
 */
export async function patientProfile(patientId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('patients')
    .select('patient_code, full_name, age_years, sex, phone, email, email_opt_in, preferred_channel, language, created_at, consent_given_at, consent_version, branches(name)')
    .eq('id', patientId)
    .maybeSingle();
  return data;
}

import type { Metadata } from 'next';
import { KpiReport } from '@/components/staff/manager/KpiReport';
import { requireRole } from '@/lib/auth/staff';
import { parseKpiRange, type KpiRow } from '@/lib/kpi';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'KPI report' };

/** Manager only. Figures come from public.kpi_summary(), which re-checks the role (and aal2 when MFA is on). */
export default async function KpiPage({ searchParams }: PageProps<'/staff/dashboard'>) {
  await requireRole('manager');
  const range = parseKpiRange((await searchParams).range);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('kpi_summary', { p_days: range });

  let problem: 'mfa' | 'missing' | 'error' | undefined;
  if (error) {
    console.warn('kpi: kpi_summary failed', error.code);
    // 42501 here means MFA (the role was checked above); PGRST202 / 42883 mean the migration is not applied.
    problem = error.code === '42501' ? 'mfa' : error.code === 'PGRST202' || error.code === '42883' ? 'missing' : 'error';
  }

  return <KpiReport rows={(data ?? []) as KpiRow[]} range={range} problem={problem} />;
}

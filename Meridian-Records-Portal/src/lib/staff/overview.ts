import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders';

// Live numbers for the staff overview. Read with the USER session, so RLS
// applies (all staff may read orders, patients and branches; no results).

function dhakaStartOfToday(): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  return new Date(`${day}T00:00:00+06:00`).toISOString();
}

export interface Overview {
  byStatus: Record<OrderStatus, number>;
  patientsToday: number;
  patientsTodayBranch: number;
  ordersToday: number;
  releasedToday: number;
  downloadedToday: number;
  branchesToday: { code: string; name: string; orders: number }[];
  latest: {
    id: string;
    order_no: string;
    status: string;
    created_at: string;
    retest_count: number;
    branches: { name: string; code: string } | null;
    patients: { id: string; patient_code: string; full_name: string } | null;
    order_items: { test_code: string }[];
  }[];
}

export async function loadOverview(branchId: string): Promise<Overview> {
  const supabase = await createClient();
  const since = dhakaStartOfToday();
  const head = { count: 'exact' as const, head: true };

  const statusCounts = await Promise.all(
    ORDER_STATUSES.map(async (s) => [s, (await supabase.from('orders').select('id', head).eq('status', s)).count ?? 0] as const),
  );

  const [patientsToday, patientsTodayBranch, released, downloaded, todaysOrders, branches, latest] = await Promise.all([
    supabase.from('patients').select('id', head).gte('created_at', since),
    supabase.from('patients').select('id', head).gte('created_at', since).eq('registered_branch_id', branchId),
    supabase.from('orders').select('id', head).gte('released_at', since),
    supabase.from('orders').select('id', head).gte('downloaded_at', since),
    supabase.from('orders').select('branch_id').gte('created_at', since).limit(2000),
    supabase.from('branches').select('id, name, code').order('code'),
    supabase
      .from('orders')
      .select('id, order_no, status, created_at, retest_count, branches(name, code), patients(id, patient_code, full_name), order_items(test_code)')
      .order('created_at', { ascending: false })
      .limit(7),
  ]);

  const perBranch = new Map<string, number>();
  for (const o of todaysOrders.data ?? []) perBranch.set(o.branch_id, (perBranch.get(o.branch_id) ?? 0) + 1);

  return {
    byStatus: Object.fromEntries(statusCounts) as Record<OrderStatus, number>,
    patientsToday: patientsToday.count ?? 0,
    patientsTodayBranch: patientsTodayBranch.count ?? 0,
    ordersToday: todaysOrders.data?.length ?? 0,
    releasedToday: released.count ?? 0,
    downloadedToday: downloaded.count ?? 0,
    branchesToday: (branches.data ?? []).map((b) => ({ code: b.code, name: b.name, orders: perBranch.get(b.id) ?? 0 })),
    latest: latest.data ?? [],
  };
}

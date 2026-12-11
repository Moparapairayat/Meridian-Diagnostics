import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { StaffRole } from '@/lib/auth/roles';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders';

// Live numbers for the staff overview. Read with the USER session, so RLS
// applies (all staff may read orders, patients and branches; no results).
// Only counts, codes, names and statuses are loaded: never result values.

const DAYS = 14;
const DHAKA = 'Asia/Dhaka';

/** YYYY-MM-DD of an instant, in Dhaka. */
function dhakaDay(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: DHAKA }).format(d);
}

function dhakaStartOf(day: string): string {
  return new Date(`${day}T00:00:00+06:00`).toISOString();
}

/** The last `n` Dhaka dates, oldest first, ending today. */
function lastDays(n: number): string[] {
  const today = new Date(`${dhakaDay(new Date())}T12:00:00+06:00`);
  return Array.from({ length: n }, (_, i) => dhakaDay(new Date(today.getTime() - (n - 1 - i) * 86_400_000)));
}

/** Which orders wait for this role next (oldest first). */
const QUEUE_STATUS: Record<StaffRole, OrderStatus> = {
  receptionist: 'registered',
  sample_collector: 'registered',
  lab_technician: 'in_lab',
  pathologist: 'resulted',
  manager: 'resulted',
};

export interface OrderRow {
  id: string;
  order_no: string;
  status: string;
  created_at: string;
  retest_count: number;
  branches: { name: string; code: string } | null;
  patients: { id: string; patient_code: string; full_name: string } | null;
  order_items: { test_code: string }[];
}

export interface Overview {
  byStatus: Record<OrderStatus, number>;
  patientsToday: number;
  patientsTodayBranch: number;
  ordersToday: number;
  releasedToday: number;
  downloadedToday: number;
  branchesToday: { code: string; name: string; orders: number }[];
  /** Orders created per Dhaka day, oldest first, ending today. */
  daily: { day: string; orders: number }[];
  queueStatus: OrderStatus;
  queue: OrderRow[];
  latest: OrderRow[];
}

const ORDER_COLUMNS = 'id, order_no, status, created_at, retest_count, branches(name, code), patients(id, patient_code, full_name), order_items(test_code)';

export async function loadOverview(branchId: string, role: StaffRole): Promise<Overview> {
  const supabase = await createClient();
  const days = lastDays(DAYS);
  const today = days[days.length - 1];
  const since = dhakaStartOf(today);
  const head = { count: 'exact' as const, head: true };
  const queueStatus = QUEUE_STATUS[role];

  const statusCounts = await Promise.all(
    ORDER_STATUSES.map(async (s) => [s, (await supabase.from('orders').select('id', head).eq('status', s)).count ?? 0] as const),
  );

  let queueQuery = supabase.from('orders').select(ORDER_COLUMNS).eq('status', queueStatus).order('created_at', { ascending: true }).limit(4);
  if (role === 'receptionist') queueQuery = queueQuery.eq('branch_id', branchId);

  const [patientsToday, patientsTodayBranch, released, downloaded, recentOrders, branches, latest, queue] = await Promise.all([
    supabase.from('patients').select('id', head).gte('created_at', since),
    supabase.from('patients').select('id', head).gte('created_at', since).eq('registered_branch_id', branchId),
    supabase.from('orders').select('id', head).gte('released_at', since),
    supabase.from('orders').select('id', head).gte('downloaded_at', since),
    supabase.from('orders').select('branch_id, created_at').gte('created_at', dhakaStartOf(days[0])).limit(5000),
    supabase.from('branches').select('id, name, code').order('code'),
    supabase.from('orders').select(ORDER_COLUMNS).order('created_at', { ascending: false }).limit(6),
    queueQuery,
  ]);

  const perDay = new Map<string, number>();
  const perBranch = new Map<string, number>();
  let ordersToday = 0;
  for (const o of recentOrders.data ?? []) {
    const day = dhakaDay(new Date(o.created_at));
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    if (day === today) {
      ordersToday += 1;
      perBranch.set(o.branch_id, (perBranch.get(o.branch_id) ?? 0) + 1);
    }
  }

  return {
    byStatus: Object.fromEntries(statusCounts) as Record<OrderStatus, number>,
    patientsToday: patientsToday.count ?? 0,
    patientsTodayBranch: patientsTodayBranch.count ?? 0,
    ordersToday,
    releasedToday: released.count ?? 0,
    downloadedToday: downloaded.count ?? 0,
    branchesToday: (branches.data ?? []).map((b) => ({ code: b.code, name: b.name, orders: perBranch.get(b.id) ?? 0 })),
    daily: days.map((day) => ({ day, orders: perDay.get(day) ?? 0 })),
    queueStatus,
    queue: queue.data ?? [],
    latest: latest.data ?? [],
  };
}

/** Small counts for the sidebar badges: how many orders wait in each work screen. */
export async function loadNavCounts(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const head = { count: 'exact' as const, head: true };
  const [collection, lab, review] = await Promise.all([
    supabase.from('orders').select('id', head).in('status', ['registered', 'collected']),
    supabase.from('orders').select('id', head).eq('status', 'in_lab'),
    supabase.from('orders').select('id', head).eq('status', 'resulted'),
  ]);
  return {
    '/staff/collection': collection.count ?? 0,
    '/staff/lab': lab.count ?? 0,
    '/staff/review': review.count ?? 0,
  };
}

import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/orders';

// Live numbers for the staff dashboard. Read with the USER session, so RLS
// applies (all staff may read orders, order items, patients, branches, staff
// names and the test catalogue). Only counts, codes, names, statuses and times
// are loaded: never result values.

const DHAKA = 'Asia/Dhaka';
const DAY_MS = 86_400_000;

export const RANGES = [7, 14, 30] as const;
export type RangeDays = (typeof RANGES)[number];

/** YYYY-MM-DD of an instant, in Dhaka. */
export function dhakaDay(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: DHAKA }).format(d);
}

/** Start of a Dhaka day (YYYY-MM-DD) as an ISO instant. */
function startOf(day: string): string {
  return new Date(`${day}T00:00:00+06:00`).toISOString();
}

/** Shift a Dhaka day by n days. */
export function addDays(day: string, n: number): string {
  return dhakaDay(new Date(new Date(`${day}T12:00:00+06:00`).getTime() + n * DAY_MS));
}

export interface Kpi {
  current: number;
  previous: number;
}

export interface ActivityEvent {
  at: string;
  kind: OrderStatus;
  orderId: string;
  orderNo: string;
  patientId: string | null;
  patientName: string | null;
  branchCode: string | null;
}

export interface Dashboard {
  range: RangeDays;
  from: string;
  today: string;
  kpi: { patients: Kpi; orders: Kpi; released: Kpi; downloaded: Kpi };
  byStatus: Record<OrderStatus, number>;
  /** Calendar month (YYYY-MM) and its orders per day. */
  month: string;
  monthDays: Record<string, number>;
  ordersToday: number;
  releasedToday: number;
  /** Mon–Sun of this week: orders per day (future days: null). */
  week: { day: string; orders: number | null }[];
  weekPrevTotal: number;
  topTests: { code: string; name: string; count: number }[];
  branches: { code: string; name: string; current: number; previous: number; mine: boolean }[];
  activity: ActivityEvent[];
  totals: { patients: number; orders: number; delivered: number; downloads: number; staff: number; tests: number };
}

const STAMPS: [keyof StampRow, OrderStatus][] = [
  ['downloaded_at', 'downloaded'],
  ['released_at', 'released'],
  ['resulted_at', 'resulted'],
  ['in_lab_at', 'in_lab'],
  ['collected_at', 'collected'],
  ['created_at', 'registered'],
];

interface StampRow {
  created_at: string;
  collected_at: string | null;
  in_lab_at: string | null;
  resulted_at: string | null;
  released_at: string | null;
  downloaded_at: string | null;
}

export async function loadDashboard(branchId: string, range: RangeDays, monthParam?: string): Promise<Dashboard> {
  const supabase = await createClient();
  const head = { count: 'exact' as const, head: true };

  const today = dhakaDay(new Date());
  const from = addDays(today, -(range - 1)); // current period: from .. today
  const prevFrom = addDays(from, -range); // previous period: prevFrom .. from-1
  const sinceCur = startOf(from);
  const sincePrev = startOf(prevFrom);
  const sinceToday = startOf(today);
  const curMs = Date.parse(sinceCur);
  const todayMs = Date.parse(sinceToday);

  // This week, Monday first.
  const dow = (new Date(`${today}T12:00:00+06:00`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -dow);
  const prevMonday = addDays(monday, -7);

  // Calendar month: ?m=YYYY-MM, never after the current month.
  const thisMonth = today.slice(0, 7);
  const month = monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) && monthParam <= thisMonth ? monthParam : thisMonth;
  const [y, m] = month.split('-').map(Number);
  const nextMonth = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;

  const count = (table: 'patients' | 'orders', column: string, gte: string, lt?: string) => {
    let q = supabase.from(table).select('id', head).gte(column, gte);
    if (lt) q = q.lt(column, lt);
    return q.then((r) => r.count ?? 0);
  };

  const [
    patientsCur,
    patientsPrev,
    releasedCur,
    releasedPrev,
    downloadedCur,
    downloadedPrev,
    releasedToday,
    statusCounts,
    periodOrders,
    monthOrders,
    weekOrders,
    items,
    branches,
    todays,
    totalPatients,
    totalOrders,
    staff,
    tests,
  ] = await Promise.all([
    count('patients', 'created_at', sinceCur),
    count('patients', 'created_at', sincePrev, sinceCur),
    count('orders', 'released_at', sinceCur),
    count('orders', 'released_at', sincePrev, sinceCur),
    count('orders', 'downloaded_at', sinceCur),
    count('orders', 'downloaded_at', sincePrev, sinceCur),
    count('orders', 'released_at', sinceToday),
    Promise.all(ORDER_STATUSES.map(async (s) => [s, (await supabase.from('orders').select('id', head).eq('status', s)).count ?? 0] as const)),
    supabase.from('orders').select('branch_id, created_at').gte('created_at', sincePrev).limit(10000),
    supabase.from('orders').select('created_at').gte('created_at', startOf(`${month}-01`)).lt('created_at', startOf(`${nextMonth}-01`)).limit(10000),
    supabase.from('orders').select('created_at').gte('created_at', startOf(prevMonday)).limit(10000),
    supabase.from('order_items').select('test_code, orders!inner(created_at)').gte('orders.created_at', sinceCur).limit(10000),
    supabase.from('branches').select('id, name, code').order('code'),
    supabase
      .from('orders')
      .select('id, order_no, created_at, collected_at, in_lab_at, resulted_at, released_at, downloaded_at, branches(code), patients(id, full_name)')
      .or(['created_at', 'collected_at', 'in_lab_at', 'resulted_at', 'released_at', 'downloaded_at'].map((c) => `${c}.gte.${sinceToday}`).join(','))
      .limit(200),
    supabase.from('patients').select('id', head),
    supabase.from('orders').select('id', head),
    supabase.from('staff_profiles').select('user_id', head).eq('active', true),
    supabase.from('test_catalog').select('code, name').eq('active', true),
  ]);

  const byStatus = Object.fromEntries(statusCounts) as Record<OrderStatus, number>;

  // Orders in the current and previous period, overall and per branch.
  let ordersCur = 0;
  let ordersPrev = 0;
  let ordersToday = 0;
  const branchCur = new Map<string, number>();
  const branchPrev = new Map<string, number>();
  for (const o of periodOrders.data ?? []) {
    const cur = Date.parse(o.created_at) >= curMs;
    if (cur) {
      ordersCur += 1;
      branchCur.set(o.branch_id, (branchCur.get(o.branch_id) ?? 0) + 1);
    } else {
      ordersPrev += 1;
      branchPrev.set(o.branch_id, (branchPrev.get(o.branch_id) ?? 0) + 1);
    }
    if (Date.parse(o.created_at) >= todayMs) ordersToday += 1;
  }

  const monthDays: Record<string, number> = {};
  for (const o of monthOrders.data ?? []) {
    const d = dhakaDay(new Date(o.created_at));
    monthDays[d] = (monthDays[d] ?? 0) + 1;
  }

  const weekCounts = new Map<string, number>();
  let weekPrevTotal = 0;
  for (const o of weekOrders.data ?? []) {
    const d = dhakaDay(new Date(o.created_at));
    if (d < monday) weekPrevTotal += d >= prevMonday && d <= addDays(prevMonday, dow) ? 1 : 0;
    else weekCounts.set(d, (weekCounts.get(d) ?? 0) + 1);
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    return { day, orders: day > today ? null : (weekCounts.get(day) ?? 0) };
  });

  const names = new Map((tests.data ?? []).map((t) => [t.code, t.name]));
  const perTest = new Map<string, number>();
  for (const it of items.data ?? []) perTest.set(it.test_code, (perTest.get(it.test_code) ?? 0) + 1);
  const topTests = [...perTest.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([code, n]) => ({ code, name: names.get(code) ?? code, count: n }));

  // Today's activity: one event per status step that happened today.
  const events: ActivityEvent[] = [];
  for (const o of todays.data ?? []) {
    for (const [col, kind] of STAMPS) {
      const at = o[col];
      if (at && Date.parse(at) >= todayMs) {
        events.push({
          at,
          kind,
          orderId: o.id,
          orderNo: o.order_no,
          patientId: o.patients?.id ?? null,
          patientName: o.patients?.full_name ?? null,
          branchCode: o.branches?.code ?? null,
        });
      }
    }
  }
  events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return {
    range,
    from,
    today,
    kpi: {
      patients: { current: patientsCur, previous: patientsPrev },
      orders: { current: ordersCur, previous: ordersPrev },
      released: { current: releasedCur, previous: releasedPrev },
      downloaded: { current: downloadedCur, previous: downloadedPrev },
    },
    byStatus,
    month,
    monthDays,
    ordersToday,
    releasedToday,
    week,
    weekPrevTotal,
    topTests,
    branches: (branches.data ?? []).map((b) => ({
      code: b.code,
      name: b.name,
      current: branchCur.get(b.id) ?? 0,
      previous: branchPrev.get(b.id) ?? 0,
      mine: b.id === branchId,
    })),
    activity: events.slice(0, 5),
    totals: {
      patients: totalPatients.count ?? 0,
      orders: totalOrders.count ?? 0,
      delivered: byStatus.released + byStatus.downloaded,
      downloads: byStatus.downloaded,
      staff: staff.count ?? 0,
      tests: tests.data?.length ?? 0,
    },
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

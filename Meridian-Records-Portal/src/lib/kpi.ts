// KPI report helpers (SPEC 12). Pure, unit-tested.

export const KPI_RANGES = [7, 30, 90] as const;
export type KpiRange = (typeof KPI_RANGES)[number];

export function parseKpiRange(value: unknown): KpiRange {
  const n = Number(value);
  return (KPI_RANGES as readonly number[]).includes(n) ? (n as KpiRange) : 30;
}

/** One row of public.kpi_summary(): a branch, or the "ALL" row for the chain. */
export interface KpiRow {
  branch_id: string | null;
  branch_code: string;
  branch_name: string;
  orders_total: number;
  released_total: number;
  median_tat_hours: number | null;
  delivered_7d: number;
  portal_delivery_pct: number | null;
  retest_orders: number;
  retest_pct: number | null;
  amended_orders: number;
  amended_pct: number | null;
  registered_today: number;
}

export function splitKpiRows(rows: readonly KpiRow[]): { total: KpiRow | null; branches: KpiRow[] } {
  return {
    total: rows.find((r) => r.branch_id === null) ?? null,
    branches: rows.filter((r) => r.branch_id !== null),
  };
}

export function formatPct(value: number | null): string {
  return value === null || !Number.isFinite(Number(value)) ? '—' : `${Number(value).toFixed(1)}%`;
}

/** 4.25 -> "4.3 h"; 50 -> "2 d 2 h" so long waits stay readable. */
export function formatHours(value: number | null): string {
  if (value === null || !Number.isFinite(Number(value))) return '—';
  const h = Number(value);
  if (h < 48) return `${h.toFixed(1)} h`;
  const days = Math.floor(h / 24);
  return `${days} d ${Math.round(h - days * 24)} h`;
}

/** Bar width for a percentage, clamped to 0–100. */
export function barWidth(value: number | null): number {
  if (value === null || !Number.isFinite(Number(value))) return 0;
  return Math.max(0, Math.min(100, Number(value)));
}

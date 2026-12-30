import { describe, expect, it } from 'vitest';
import { auditHref, describeDetails, dhakaRange, parseAuditFilters, shortId } from '@/lib/audit-view';
import { barWidth, formatHours, formatPct, parseKpiRange, splitKpiRows, type KpiRow } from '@/lib/kpi';

const row = (over: Partial<KpiRow>): KpiRow => ({
  branch_id: 'b1',
  branch_code: 'CEN',
  branch_name: 'Central',
  orders_total: 2,
  released_total: 2,
  median_tat_hours: 36,
  delivered_7d: 1,
  portal_delivery_pct: 50,
  retest_orders: 1,
  retest_pct: 50,
  amended_orders: 1,
  amended_pct: 50,
  registered_today: 0,
  ...over,
});

describe('KPI report helpers', () => {
  it('accepts only the offered periods', () => {
    expect(parseKpiRange('7')).toBe(7);
    expect(parseKpiRange('90')).toBe(90);
    expect(parseKpiRange('365')).toBe(30);
    expect(parseKpiRange(undefined)).toBe(30);
  });

  it('separates the chain total from the branches', () => {
    const { total, branches } = splitKpiRows([row({}), row({ branch_id: null, branch_code: 'ALL' })]);
    expect(total?.branch_code).toBe('ALL');
    expect(branches).toHaveLength(1);
  });

  it('formats empty values as a dash', () => {
    expect(formatPct(null)).toBe('—');
    expect(formatPct(33.333)).toBe('33.3%');
    expect(formatHours(null)).toBe('—');
    expect(formatHours(4.25)).toBe('4.3 h');
    expect(formatHours(50)).toBe('2 d 2 h');
  });

  it('clamps bar widths', () => {
    expect(barWidth(null)).toBe(0);
    expect(barWidth(140)).toBe(100);
    expect(barWidth(-3)).toBe(0);
  });
});

describe('audit log filters', () => {
  it('keeps only known values', () => {
    const f = parseAuditFilters({ role: 'manager', action: 'drop table', table: 'secrets', page: '-2', from: '2026-12-01' });
    expect(f).toMatchObject({ role: 'manager', action: null, table: null, page: 1, from: '2026-12-01', to: null, tab: 'activity' });
  });

  it('swaps dates given in the wrong order and rejects impossible dates', () => {
    expect(parseAuditFilters({ from: '2026-12-20', to: '2026-12-01' })).toMatchObject({ from: '2026-12-01', to: '2026-12-20' });
    expect(parseAuditFilters({ from: '2026-02-30' }).from).toBeNull();
  });

  it('turns Dhaka days into UTC bounds', () => {
    expect(dhakaRange('2026-12-01', '2026-12-01')).toEqual({ gte: '2026-11-30T18:00:00.000Z', lt: '2026-12-01T18:00:00.000Z' });
    expect(dhakaRange(null, null)).toEqual({});
  });

  it('builds links that keep the filters', () => {
    const f = parseAuditFilters({ role: 'pathologist', page: '2' });
    expect(auditHref(f)).toBe('/staff/audit?role=pathologist&page=2');
    expect(auditHref(f, { page: 1 })).toBe('/staff/audit?role=pathologist');
    expect(auditHref(f, { tab: 'notifications', page: 1 })).toBe('/staff/audit?tab=notifications');
  });

  it('summarises details without values', () => {
    expect(describeDetails({ op: 'update', columns: ['collected_at', 'status', 'updated_at'], status: { from: 'registered', to: 'collected' } })).toBe(
      'status registered → collected · fields: collected_at',
    );
    expect(describeDetails({ by: 'code', results: 1 })).toBe('by: code · results: 1');
    expect(describeDetails(null)).toBe('');
    expect(shortId('0123456789abcdef')).toBe('01234567');
  });
});

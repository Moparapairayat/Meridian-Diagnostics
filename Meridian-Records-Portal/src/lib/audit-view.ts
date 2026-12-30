// Audit log viewer helpers (SPEC 7.3, 11). Pure, unit-tested.

export const AUDIT_PAGE_SIZE = 50;

export const AUDIT_ACTIONS: Record<string, string> = {
  insert: 'Created',
  update: 'Changed',
  delete: 'Deleted',
  view_patient: 'Opened patient record',
  search: 'Searched patients',
  view_results: 'Viewed results',
  view_report: 'Viewed report',
  portal_login: 'Portal login',
  portal_download: 'Portal download',
  portal_otp_failed: 'Wrong portal code',
  portal_locked: 'Portal locked',
  portal_view_profile: 'Portal profile viewed',
  verify_report: 'Report verified (QR)',
};

export const AUDIT_TABLES = ['patients', 'orders', 'results', 'reports', 'invoices', 'kb_articles', 'staff_profiles', 'app_settings'] as const;

export const AUDIT_ROLES = ['receptionist', 'sample_collector', 'lab_technician', 'pathologist', 'manager', 'patient', 'system', 'public'] as const;

export const ROLE_TEXT: Record<string, string> = {
  receptionist: 'Receptionist',
  sample_collector: 'Sample collector',
  lab_technician: 'Lab technician',
  pathologist: 'Pathologist',
  manager: 'Manager',
  patient: 'Patient',
  system: 'System',
  public: 'Public',
};

export const NOTIFICATION_TYPES: Record<string, string> = {
  otp_code: 'One-time code',
  registration_confirmation: 'Registration confirmation',
  report_ready: 'Report ready',
  portal_login_alert: 'Portal login alert',
  retest_requested: 'Re-test requested',
  kb_review_due: 'Article review due',
  otp_lockout_alert: 'Portal lockout alert',
};

export interface AuditFilters {
  tab: 'activity' | 'notifications';
  from: string | null;
  to: string | null;
  role: string | null;
  action: string | null;
  table: string | null;
  page: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function realDate(v: unknown): string | null {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
}

/** Reads the filter query string; anything unknown is ignored rather than passed to the database. */
export function parseAuditFilters(params: Record<string, string | string[] | undefined>): AuditFilters {
  const one = (k: string) => (typeof params[k] === 'string' ? (params[k] as string) : undefined);
  const page = Number(one('page'));
  let from = realDate(one('from'));
  let to = realDate(one('to'));
  if (from && to && from > to) [from, to] = [to, from];
  const role = one('role');
  const action = one('action');
  const table = one('table');
  return {
    tab: one('tab') === 'notifications' ? 'notifications' : 'activity',
    from,
    to,
    role: role && (AUDIT_ROLES as readonly string[]).includes(role) ? role : null,
    action: action && action in AUDIT_ACTIONS ? action : null,
    table: table && (AUDIT_TABLES as readonly string[]).includes(table) ? table : null,
    page: Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1,
  };
}

/** Dhaka calendar days -> [start, end) as ISO instants (end is the next midnight). */
export function dhakaRange(from: string | null, to: string | null): { gte?: string; lt?: string } {
  const out: { gte?: string; lt?: string } = {};
  if (from) out.gte = new Date(`${from}T00:00:00+06:00`).toISOString();
  if (to) out.lt = new Date(new Date(`${to}T00:00:00+06:00`).getTime() + 86_400_000).toISOString();
  return out;
}

export function auditHref(f: AuditFilters, change: Partial<AuditFilters> = {}): string {
  const n = { ...f, ...change };
  const sp = new URLSearchParams();
  if (n.tab === 'notifications') sp.set('tab', 'notifications');
  if (n.from) sp.set('from', n.from);
  if (n.to) sp.set('to', n.to);
  if (n.tab === 'activity') {
    if (n.role) sp.set('role', n.role);
    if (n.action) sp.set('action', n.action);
    if (n.table) sp.set('table', n.table);
  }
  if (n.page > 1) sp.set('page', String(n.page));
  const s = sp.toString();
  return s ? `/staff/audit?${s}` : '/staff/audit';
}

/**
 * Short, readable summary of an audit row's details. Details only ever hold
 * column names, status changes and counts (SPEC 7.3), never values.
 */
export function describeDetails(details: unknown): string {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return '';
  const d = details as Record<string, unknown>;
  const parts: string[] = [];
  const status = d.status as { from?: unknown; to?: unknown } | undefined;
  if (status && typeof status === 'object' && typeof status.to === 'string') {
    parts.push(`status ${typeof status.from === 'string' ? status.from : '—'} → ${status.to}`);
  }
  if (Array.isArray(d.columns)) {
    const cols = d.columns.filter((c): c is string => typeof c === 'string' && c !== 'updated_at' && c !== 'status');
    if (cols.length) parts.push(`fields: ${cols.slice(0, 6).join(', ')}${cols.length > 6 ? ` +${cols.length - 6}` : ''}`);
  }
  for (const [k, v] of Object.entries(d)) {
    if (k === 'op' || k === 'columns' || k === 'status') continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') parts.push(`${k.replace(/_/g, ' ')}: ${v}`);
  }
  const text = parts.join(' · ');
  return text.length > 140 ? `${text.slice(0, 139)}…` : text;
}

/** First 8 characters of a UUID, for display only. */
export function shortId(id: string | null): string {
  return id ? id.slice(0, 8) : '—';
}

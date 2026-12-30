import Link from 'next/link';
import { ScrollText } from 'lucide-react';
import { Alert, Badge, EmptyState, PageHeader, type Tone } from '@/components/ui/primitives';
import { buttonClass, inputClass, labelClass } from '@/components/ui/styles';
import {
  AUDIT_ACTIONS,
  AUDIT_PAGE_SIZE,
  AUDIT_ROLES,
  AUDIT_TABLES,
  NOTIFICATION_TYPES,
  ROLE_TEXT,
  auditHref,
  describeDetails,
  shortId,
  type AuditFilters,
} from '@/lib/audit-view';
import { formatDhakaDateTime } from '@/lib/format';

export interface AuditRow {
  id: number;
  at: string;
  actorName: string | null;
  actorRole: string;
  branchCode: string | null;
  action: string;
  table: string | null;
  recordId: string | null;
  details: unknown;
}

export interface NotificationRow {
  id: string;
  createdAt: string;
  type: string;
  channel: string;
  recipientMasked: string;
  status: string;
  error: string | null;
}

const ACTION_TONE: Record<string, Tone> = {
  insert: 'success',
  update: 'info',
  delete: 'danger',
  portal_otp_failed: 'warning',
  portal_locked: 'danger',
};

function Tabs({ f }: { f: AuditFilters }) {
  const tabs = [
    { key: 'activity' as const, label: 'Activity' },
    { key: 'notifications' as const, label: 'Notifications' },
  ];
  return (
    <nav aria-label="Log" className="mb-5 inline-flex rounded-full bg-sunken p-1 ring-1 ring-line">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={auditHref(f, { tab: t.key, page: 1 })}
          aria-current={f.tab === t.key ? 'page' : undefined}
          className={`inline-flex min-h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
            f.tab === t.key ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

function Select({ id, label, value, options }: { id: string; label: string; value: string | null; options: [string, string][] }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} name={id} defaultValue={value ?? ''} className={inputClass}>
        <option value="">All</option>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function Filters({ f }: { f: AuditFilters }) {
  return (
    <form method="get" action="/staff/audit" className="rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      {f.tab === 'notifications' && <input type="hidden" name="tab" value="notifications" />}
      <div className={`grid gap-4 sm:grid-cols-2 ${f.tab === 'activity' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        <div className="space-y-1.5">
          <label htmlFor="from" className={labelClass}>
            From
          </label>
          <input id="from" name="from" type="date" defaultValue={f.from ?? ''} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="to" className={labelClass}>
            To
          </label>
          <input id="to" name="to" type="date" defaultValue={f.to ?? ''} className={inputClass} />
        </div>
        {f.tab === 'activity' && (
          <>
            <Select id="role" label="Who" value={f.role} options={AUDIT_ROLES.map((r) => [r, ROLE_TEXT[r]])} />
            <Select id="action" label="Action" value={f.action} options={Object.entries(AUDIT_ACTIONS)} />
            <Select id="table" label="Record type" value={f.table} options={AUDIT_TABLES.map((t) => [t, t.replace(/_/g, ' ')])} />
          </>
        )}
        <div className={`flex items-end gap-2 ${f.tab === 'activity' ? 'sm:col-span-2 lg:col-span-5' : 'sm:col-span-2'}`}>
          <button type="submit" className={buttonClass({ variant: 'dark' })}>
            Apply filters
          </button>
          <Link href={auditHref({ ...f, from: null, to: null, role: null, action: null, table: null, page: 1 })} className={buttonClass({ variant: 'ghost' })}>
            Clear
          </Link>
        </div>
      </div>
    </form>
  );
}

function Pager({ f, total }: { f: AuditFilters; total: number }) {
  const first = total === 0 ? 0 : (f.page - 1) * AUDIT_PAGE_SIZE + 1;
  const last = Math.min(total, f.page * AUDIT_PAGE_SIZE);
  const hasNext = last < total;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-ink-muted" role="status">
        Showing {first.toLocaleString('en-IN')}–{last.toLocaleString('en-IN')} of {total.toLocaleString('en-IN')}
      </p>
      <div className="flex gap-2">
        {f.page > 1 ? (
          <Link href={auditHref(f, { page: f.page - 1 })} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
            ← Newer
          </Link>
        ) : null}
        {hasNext ? (
          <Link href={auditHref(f, { page: f.page + 1 })} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
            Older →
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Manager audit viewer (SPEC 11): the append-only audit log and the notification log. */
export function AuditLogView({
  filters: f,
  rows,
  notifications,
  total,
  mfaBlocked,
  failed,
}: {
  filters: AuditFilters;
  rows: AuditRow[];
  notifications: NotificationRow[];
  total: number;
  mfaBlocked: boolean;
  failed: boolean;
}) {
  return (
    <div>
      <PageHeader
        eyebrow="Manager"
        title="Audit log"
        description="Every change is recorded by the database and every record view by the app. Entries cannot be edited or deleted, even by managers."
      />
      <Tabs f={f} />
      <Filters f={f} />

      <div className="mt-5 space-y-3">
        {mfaBlocked && (
          <Alert tone="warning" title="Verification needed">
            Manager MFA is switched on. The log stays hidden until you verify this session with your authenticator app.
          </Alert>
        )}
        {failed && <Alert tone="danger">The log could not be loaded. Refresh the page to try again.</Alert>}
      </div>

      {f.tab === 'activity' && !failed && (
        <section aria-label="Activity" className="mt-5 rounded-2xl border border-line bg-surface shadow-xs">
          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={ScrollText} title="No entries" description="Nothing matches these filters." />
            </div>
          ) : (
            <div className="overflow-x-auto px-5 py-3">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <caption className="sr-only">Audit log entries, newest first</caption>
                <thead className="border-b border-line text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">When (Dhaka)</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Who</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Action</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Record</th>
                    <th scope="col" className="py-2 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="tabular py-2.5 pr-3 whitespace-nowrap text-ink-2">{formatDhakaDateTime(r.at)}</td>
                      <td className="py-2.5 pr-3">
                        <span className="block font-semibold text-ink">{r.actorName ?? ROLE_TEXT[r.actorRole] ?? r.actorRole}</span>
                        <span className="block text-xs text-ink-muted">
                          {ROLE_TEXT[r.actorRole] ?? r.actorRole}
                          {r.branchCode ? ` · ${r.branchCode}` : ''}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge tone={ACTION_TONE[r.action] ?? 'neutral'}>{AUDIT_ACTIONS[r.action] ?? r.action}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className="text-ink-2">{r.table ? r.table.replace(/_/g, ' ') : '—'}</span>{' '}
                        <span className="font-mono text-xs text-ink-muted">{shortId(r.recordId)}</span>
                      </td>
                      <td className="py-2.5 text-ink-muted">{describeDetails(r.details) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {f.tab === 'notifications' && !failed && (
        <section aria-label="Notifications" className="mt-5 rounded-2xl border border-line bg-surface shadow-xs">
          {notifications.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={ScrollText} title="No notifications" description="Nothing matches these dates." />
            </div>
          ) : (
            <div className="overflow-x-auto px-5 py-3">
              <table className="w-full min-w-[46rem] text-left text-sm">
                <caption className="sr-only">Notification log, newest first. Recipients are masked; message bodies are never stored.</caption>
                <thead className="border-b border-line text-ink-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">When (Dhaka)</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Type</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Channel</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Recipient</th>
                    <th scope="col" className="py-2 font-semibold">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {notifications.map((n) => (
                    <tr key={n.id} className="align-top">
                      <td className="tabular py-2.5 pr-3 whitespace-nowrap text-ink-2">{formatDhakaDateTime(n.createdAt)}</td>
                      <td className="py-2.5 pr-3 font-medium text-ink">{NOTIFICATION_TYPES[n.type] ?? n.type}</td>
                      <td className="py-2.5 pr-3 text-ink-2">{n.channel === 'sms_demo' ? 'SMS (demo)' : 'Email'}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-ink-2">{n.recipientMasked}</td>
                      <td className="py-2.5">
                        <Badge tone={n.status === 'sent' ? 'success' : 'danger'} dot>
                          {n.status === 'sent' ? 'Sent' : 'Failed'}
                        </Badge>
                        {n.error && <span className="mt-1 block text-xs text-ink-muted">{n.error}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {!failed && <Pager f={f} total={total} />}
      <p className="mt-6 text-xs text-ink-muted">Details show only which fields changed and status moves, never patient data or result values.</p>
    </div>
  );
}

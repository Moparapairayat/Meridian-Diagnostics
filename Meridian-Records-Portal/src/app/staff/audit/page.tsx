import type { Metadata } from 'next';
import { AuditLogView, type AuditRow, type NotificationRow } from '@/components/staff/manager/AuditLogView';
import { requireRole } from '@/lib/auth/staff';
import { AUDIT_PAGE_SIZE, dhakaRange, parseAuditFilters } from '@/lib/audit-view';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Audit log' };

/**
 * Manager only (requireRole here, the "manager reads audit log" policy in the
 * database, plus aal2 while MFA is enforced). Read with the user session, so
 * RLS decides what is returned. Filters are whitelisted in parseAuditFilters.
 */
export default async function AuditPage({ searchParams }: PageProps<'/staff/audit'>) {
  await requireRole('manager');
  const f = parseAuditFilters(await searchParams);
  const supabase = await createClient();
  const range = dhakaRange(f.from, f.to);
  const offset = (f.page - 1) * AUDIT_PAGE_SIZE;

  const [{ data: claims }, { data: settings }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from('app_settings').select('require_manager_mfa').eq('id', 1).maybeSingle(),
  ]);
  const mfaBlocked = Boolean(settings?.require_manager_mfa) && claims?.claims?.aal !== 'aal2';

  let rows: AuditRow[] = [];
  let notifications: NotificationRow[] = [];
  let total = 0;
  let failed = false;
  // PGRST103 = page past the end (for example an old link): show an empty page, not an error.

  if (f.tab === 'activity') {
    let q = supabase
      .from('audit_log')
      .select('id, at, actor_id, actor_role, branch_id, action, table_name, record_id, details', { count: 'exact' })
      .order('at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + AUDIT_PAGE_SIZE - 1);
    if (range.gte) q = q.gte('at', range.gte);
    if (range.lt) q = q.lt('at', range.lt);
    if (f.role) q = q.eq('actor_role', f.role);
    if (f.action) q = q.eq('action', f.action);
    if (f.table) q = q.eq('table_name', f.table);
    const { data, count, error } = await q;
    if (error && error.code !== 'PGRST103') {
      console.warn('audit: list failed', error.code);
      failed = true;
    } else if (!error) {
      total = count ?? 0;
      const actorIds = [...new Set((data ?? []).map((r) => r.actor_id).filter((id): id is string => Boolean(id)))];
      const [{ data: people }, { data: branches }] = await Promise.all([
        actorIds.length ? supabase.from('staff_profiles').select('user_id, full_name').in('user_id', actorIds) : Promise.resolve({ data: [] as { user_id: string; full_name: string }[] }),
        supabase.from('branches').select('id, code'),
      ]);
      const nameOf = new Map((people ?? []).map((p) => [p.user_id, p.full_name]));
      const codeOf = new Map((branches ?? []).map((b) => [b.id, b.code]));
      rows = (data ?? []).map((r) => ({
        id: r.id,
        at: r.at,
        actorName: r.actor_id ? (nameOf.get(r.actor_id) ?? null) : null,
        actorRole: r.actor_role,
        branchCode: r.branch_id ? (codeOf.get(r.branch_id) ?? null) : null,
        action: r.action,
        table: r.table_name,
        recordId: r.record_id,
        details: r.details,
      }));
    }
  } else {
    let q = supabase
      .from('notifications')
      .select('id, created_at, type, channel, recipient_masked, status, error', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + AUDIT_PAGE_SIZE - 1);
    if (range.gte) q = q.gte('created_at', range.gte);
    if (range.lt) q = q.lt('created_at', range.lt);
    const { data, count, error } = await q;
    if (error && error.code !== 'PGRST103') {
      console.warn('audit: notifications failed', error.code);
      failed = true;
    } else if (!error) {
      total = count ?? 0;
      notifications = (data ?? []).map((n) => ({
        id: n.id,
        createdAt: n.created_at,
        type: n.type,
        channel: n.channel,
        recipientMasked: n.recipient_masked,
        status: n.status,
        error: n.error,
      }));
    }
  }

  return <AuditLogView filters={f} rows={rows} notifications={notifications} total={total} mfaBlocked={mfaBlocked} failed={failed} />;
}

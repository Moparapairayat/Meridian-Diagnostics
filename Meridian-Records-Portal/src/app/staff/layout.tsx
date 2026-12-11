import type { Metadata } from 'next';
import { IdleTimeout } from '@/components/staff/IdleTimeout';
import { StaffShell } from '@/components/staff/StaffShell';
import { ROLE_LABELS, navFor, type StaffRole } from '@/lib/auth/roles';
import { requireStaff } from '@/lib/auth/staff';
import { loadNavCounts } from '@/lib/staff/overview';

export const metadata: Metadata = { title: { default: 'Staff', template: '%s · Staff · Meridian Records Portal' } };

const QUEUE_SCREENS = new Set(['/staff/collection', '/staff/lab', '/staff/review']);

/** Each role's main task, shown as a button in the top bar. */
const MAIN_ACTION: Partial<Record<StaffRole, { href: string; label: string }>> = {
  receptionist: { href: '/staff/register', label: 'Register patient' },
  sample_collector: { href: '/staff/collection', label: 'Open collection' },
  lab_technician: { href: '/staff/lab', label: 'Open lab worklist' },
  pathologist: { href: '/staff/review', label: 'Start reviewing' },
};

/** Guard for every /staff page: active staff only, idle re-check on each request. */
export default async function StaffLayout({ children }: LayoutProps<'/staff'>) {
  const staff = await requireStaff();
  const items = navFor(staff.role);
  // Badge counts only for roles that have a work queue screen.
  const counts = items.some((i) => QUEUE_SCREENS.has(i.href)) ? await loadNavCounts() : {};

  return (
    <StaffShell
      items={items}
      counts={counts}
      action={MAIN_ACTION[staff.role]}
      user={{ fullName: staff.fullName, roleLabel: ROLE_LABELS[staff.role], branchName: staff.branchName, branchCode: staff.branchCode }}
    >
      <IdleTimeout />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 py-7 sm:px-6 lg:px-10 lg:py-8 print:m-0 print:p-0">
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>
    </StaffShell>
  );
}

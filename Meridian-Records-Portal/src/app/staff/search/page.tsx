import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/primitives';
import { requireStaff } from '@/lib/auth/staff';
import { SearchClient } from './SearchClient';

export const metadata: Metadata = { title: 'Search patients' };

export default async function SearchPage() {
  const staff = await requireStaff();
  return (
    <div>
      <PageHeader
        eyebrow="All branches"
        title="Search patients"
        description="One record per patient, visible from every branch. Search first, so returning patients are never registered twice."
      />
      <SearchClient canRegister={staff.role === 'receptionist'} />
    </div>
  );
}

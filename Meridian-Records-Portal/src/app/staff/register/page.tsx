import type { Metadata } from 'next';
import { OrderConfirmation } from '@/components/staff/OrderConfirmation';
import { PageHeader } from '@/components/ui/primitives';
import { requireRole } from '@/lib/auth/staff';
import { UUID_RE } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = { title: 'Register patient' };

export default async function RegisterPage({ searchParams }: PageProps<'/staff/register'>) {
  const staff = await requireRole('receptionist');
  const { done } = await searchParams;

  if (typeof done === 'string' && UUID_RE.test(done)) {
    return <OrderConfirmation orderId={done} againHref="/staff/register" againLabel="Register another" />;
  }

  const supabase = await createClient();
  const { data: tests } = await supabase
    .from('test_catalog')
    .select('code, name, specimen, price_bdt')
    .eq('active', true)
    .order('name');

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow={`Reception · ${staff.branchName} branch`}
        title="Register patient"
        description="Type the details once. The order, invoice and barcode labels are created from them. Search first: returning patients get a New order instead."
      />
      <RegisterForm tests={tests ?? []} />
    </div>
  );
}

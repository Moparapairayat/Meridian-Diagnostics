import type { Metadata } from 'next';
import Link from 'next/link';
import { Printer, TestTubeDiagonal, Truck } from 'lucide-react';
import { ActionForm } from '@/components/staff/ActionForm';
import { CountPill } from '@/components/ui/dashboard';
import { EmptyState, PageHeader, SectionTitle } from '@/components/ui/primitives';
import { OrderCard, WORKLIST_SELECT } from '@/components/staff/OrderCard';
import { secondaryButtonClass } from '@/components/ui/styles';
import { requireRole } from '@/lib/auth/staff';
import { createClient } from '@/lib/supabase/server';
import { markCollected, sendToLab } from './actions';

export const metadata: Metadata = { title: 'Collection' };

export default async function CollectionPage() {
  await requireRole('sample_collector');
  const supabase = await createClient();

  const [{ data: toCollect }, { data: toSend }] = await Promise.all([
    supabase.from('orders').select(WORKLIST_SELECT).eq('status', 'registered').order('created_at').limit(100),
    supabase.from('orders').select(WORKLIST_SELECT).eq('status', 'collected').order('created_at').limit(100),
  ]);

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Worklist · all branches"
        title="Sample collection"
        description="Print the labels, collect the sample in front of the patient, then send it to the central lab."
      />

      <section aria-labelledby="collect-heading" className="space-y-3">
        <SectionTitle id="collect-heading" aside={<CountPill n={toCollect?.length ?? 0} />}>To collect</SectionTitle>
        {!toCollect?.length && <EmptyState icon={TestTubeDiagonal} title="Nothing to collect" description="New orders from reception appear here." />}
        <ul className="space-y-3">
          {toCollect?.map((order) => (
            <OrderCard key={order.id} order={order}>
              <Link href={`/staff/labels/${order.id}`} className={secondaryButtonClass}>
                <Printer aria-hidden="true" />
                Print labels
              </Link>
              <ActionForm action={markCollected} fields={{ orderId: order.id }} label="Mark collected" pendingLabel="Saving…" />
            </OrderCard>
          ))}
        </ul>
      </section>

      <section aria-labelledby="send-heading" className="space-y-3">
        <SectionTitle id="send-heading" aside={<CountPill n={toSend?.length ?? 0} />}>Collected, ready for the lab</SectionTitle>
        {!toSend?.length && <EmptyState icon={Truck} title="Nothing waiting to be sent" description="Collected samples appear here until you send them to the lab." />}
        <ul className="space-y-3">
          {toSend?.map((order) => (
            <OrderCard key={order.id} order={order}>
              <ActionForm action={sendToLab} fields={{ orderId: order.id }} label="Send to lab" pendingLabel="Sending…" />
            </OrderCard>
          ))}
        </ul>
      </section>
    </div>
  );
}

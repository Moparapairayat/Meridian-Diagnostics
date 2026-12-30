import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/primitives';
import { requireRole } from '@/lib/auth/staff';
import { dhakaToday } from '@/lib/knowledge/kb';
import { createArticle } from '../actions';
import { ArticleForm } from '../ArticleForm';

export const metadata: Metadata = { title: 'New article' };

function inDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00+06:00`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default async function NewArticlePage() {
  await requireRole('manager');
  const today = dhakaToday();
  return (
    <div>
      <PageHeader
        back={{ href: '/staff/knowledge', label: 'Knowledge Hub' }}
        eyebrow="Manager"
        title="New article"
        description="Write it once in English and Bangla. Staff see it as soon as it is published."
      />
      <ArticleForm
        action={createArticle}
        cancelHref="/staff/knowledge"
        minReviewDate={today}
        initial={{ slug: '', category: 'sop', titleEn: '', titleBn: '', bodyEn: '', bodyBn: '', reviewDate: inDays(today, 180), published: true }}
      />
    </div>
  );
}

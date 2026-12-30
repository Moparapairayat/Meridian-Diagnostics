import type { Metadata } from 'next';
import { KnowledgeBrowser } from '@/components/staff/knowledge/KnowledgeBrowser';
import { requireStaff } from '@/lib/auth/staff';
import { listArticles } from '@/lib/knowledge/data';
import { dhakaToday, isKbCategory, kbSearchTerm } from '@/lib/knowledge/kb';

export const metadata: Metadata = { title: 'Knowledge Hub' };

/** All staff read; managers also see drafts and can add articles (SPEC 10). */
export default async function KnowledgePage({ searchParams }: PageProps<'/staff/knowledge'>) {
  const staff = await requireStaff();
  const params = await searchParams;
  const rawQuery = typeof params.q === 'string' ? params.q.slice(0, 60) : '';
  const term = kbSearchTerm(rawQuery);
  const category = isKbCategory(params.category) ? params.category : null;
  const { items, failed } = await listArticles({ term, category });

  return (
    <KnowledgeBrowser
      items={items}
      term={term}
      rawQuery={rawQuery}
      category={category}
      today={dhakaToday()}
      canEdit={staff.role === 'manager'}
      failed={failed}
    />
  );
}

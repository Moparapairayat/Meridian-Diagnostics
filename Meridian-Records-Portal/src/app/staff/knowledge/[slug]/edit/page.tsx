import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/primitives';
import { requireRole } from '@/lib/auth/staff';
import { getArticle } from '@/lib/knowledge/data';
import { SLUG_RE, dhakaToday } from '@/lib/knowledge/kb';
import { updateArticle } from '../../actions';
import { ArticleForm } from '../../ArticleForm';

export const metadata: Metadata = { title: 'Edit article' };

export default async function EditArticlePage({ params }: PageProps<'/staff/knowledge/[slug]/edit'>) {
  await requireRole('manager');
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const a = await getArticle(slug);
  if (!a) notFound();

  return (
    <div>
      <PageHeader
        back={{ href: `/staff/knowledge/${a.slug}`, label: 'Back to the article' }}
        eyebrow={`Manager · version ${a.version}`}
        title="Edit article"
        description="Update the text in both languages and set the next review date."
      />
      <ArticleForm
        action={updateArticle}
        cancelHref={`/staff/knowledge/${a.slug}`}
        minReviewDate={dhakaToday()}
        initial={{
          id: a.id,
          slug: a.slug,
          category: a.category,
          titleEn: a.titleEn,
          titleBn: a.titleBn,
          bodyEn: a.bodyEn,
          bodyBn: a.bodyBn,
          reviewDate: a.reviewDate,
          published: a.published,
        }}
      />
    </div>
  );
}

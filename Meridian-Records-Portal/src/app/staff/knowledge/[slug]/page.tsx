import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/staff/knowledge/ArticleView';
import { requireStaff } from '@/lib/auth/staff';
import { getArticle } from '@/lib/knowledge/data';
import { SLUG_RE, dhakaToday } from '@/lib/knowledge/kb';

export async function generateMetadata({ params }: PageProps<'/staff/knowledge/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const article = SLUG_RE.test(slug) ? await getArticle(slug) : null;
  return { title: article ? article.titleEn : 'Article' };
}

export default async function ArticlePage({ params, searchParams }: PageProps<'/staff/knowledge/[slug]'>) {
  const staff = await requireStaff();
  const { slug } = await params;
  const sp = await searchParams;
  if (!SLUG_RE.test(slug)) notFound();
  const article = await getArticle(slug);
  if (!article) notFound();

  const saved = sp.saved === 'new' || sp.saved === 'edit' ? sp.saved : undefined;
  return <ArticleView article={article} lang={sp.lang === 'bn' ? 'bn' : 'en'} today={dhakaToday()} canEdit={staff.role === 'manager'} saved={saved} />;
}

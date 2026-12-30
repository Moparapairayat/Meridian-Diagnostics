import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { isKbCategory, kbSearchFilter, type KbCategory } from './kb';

// Knowledge Hub reads with the USER session, so RLS applies: staff see
// published articles, managers also see drafts (SPEC 10). Search text is
// never logged; articles hold no personal data.

export interface KbListItem {
  id: string;
  slug: string;
  category: KbCategory;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  ownerName: string;
  version: number;
  reviewDate: string;
  updatedAt: string;
  published: boolean;
}

export interface KbArticle extends KbListItem {
  bodyBn: string;
  ownerId: string;
}

const LIST_SELECT = 'id, slug, category, title_en, title_bn, body_en, version, review_date, updated_at, published, staff_profiles(full_name)';

type Row = {
  id: string;
  slug: string;
  category: string;
  title_en: string;
  title_bn: string;
  body_en: string;
  version: number;
  review_date: string;
  updated_at: string;
  published: boolean;
  staff_profiles: { full_name: string } | null;
};

function toItem(r: Row): KbListItem {
  return {
    id: r.id,
    slug: r.slug,
    category: isKbCategory(r.category) ? r.category : 'faq',
    titleEn: r.title_en,
    titleBn: r.title_bn,
    bodyEn: r.body_en,
    ownerName: r.staff_profiles?.full_name ?? 'Unknown',
    version: r.version,
    reviewDate: r.review_date,
    updatedAt: r.updated_at,
    published: r.published,
  };
}

export async function listArticles({ term, category }: { term: string | null; category: KbCategory | null }): Promise<{ items: KbListItem[]; failed: boolean }> {
  const supabase = await createClient();
  let query = supabase.from('kb_articles').select(LIST_SELECT).order('title_en').limit(200);
  if (category) query = query.eq('category', category);
  if (term) query = query.or(kbSearchFilter(term));
  const { data, error } = await query.overrideTypes<Row[], { merge: false }>();
  if (error) {
    console.warn('kb: list failed', error.code);
    return { items: [], failed: true };
  }
  return { items: (data ?? []).map(toItem), failed: false };
}

export async function getArticle(slug: string): Promise<KbArticle | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('kb_articles')
    .select(`${LIST_SELECT}, body_bn, owner_id`)
    .eq('slug', slug)
    .maybeSingle()
    .overrideTypes<Row & { body_bn: string; owner_id: string }, { merge: false }>();
  if (error) console.warn('kb: get failed', error.code);
  if (!data) return null;
  return { ...toItem(data), bodyBn: data.body_bn, ownerId: data.owner_id };
}

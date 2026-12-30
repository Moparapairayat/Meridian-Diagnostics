'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/staff';
import { dhakaToday, isKbCategory, readKbForm, type KbArticleInput, type KbCategory } from '@/lib/knowledge/kb';
import { UUID_RE } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export interface ArticleFormValues {
  id?: string;
  slug: string;
  category: KbCategory;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  reviewDate: string;
  published: boolean;
}

export interface ArticleFormState {
  error?: string;
  fieldErrors?: Partial<Record<keyof KbArticleInput, string>>;
  /** What was typed, returned on a failed save so the form keeps it. */
  values?: Omit<ArticleFormValues, 'id'>;
}

function typedValues(formData: FormData): Omit<ArticleFormValues, 'id'> {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === 'string' ? v.slice(0, 20000) : '';
  };
  const category = get('category');
  return {
    slug: get('slug').slice(0, 80),
    category: isKbCategory(category) ? category : 'sop',
    titleEn: get('titleEn').slice(0, 150),
    titleBn: get('titleBn').slice(0, 150),
    bodyEn: get('bodyEn'),
    bodyBn: get('bodyBn'),
    reviewDate: get('reviewDate').slice(0, 10),
    published: formData.get('published') === 'on',
  };
}

/** Validates the form; the review date must be today or later (Asia/Dhaka). */
function validate(formData: FormData): { ok: true; data: KbArticleInput } | { ok: false; state: ArticleFormState } {
  const parsed = readKbForm(formData);
  if (!parsed.success) {
    const fieldErrors: ArticleFormState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof KbArticleInput;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, state: { error: 'Check the highlighted fields.', fieldErrors, values: typedValues(formData) } };
  }
  if (parsed.data.reviewDate < dhakaToday()) {
    return {
      ok: false,
      state: { error: 'Check the highlighted fields.', fieldErrors: { reviewDate: 'The next review date must be today or later.' }, values: typedValues(formData) },
    };
  }
  return { ok: true, data: parsed.data };
}

/**
 * Managers only (checked here and by RLS). The database sets version 1 and
 * updated_at, and the audit trigger records the insert.
 */
export async function createArticle(_prev: ArticleFormState, formData: FormData): Promise<ArticleFormState> {
  const staff = await requireRole('manager');
  const v = validate(formData);
  if (!v.ok) return v.state;
  const a = v.data;

  const supabase = await createClient();
  const { error } = await supabase.from('kb_articles').insert({
    slug: a.slug,
    category: a.category,
    title_en: a.titleEn,
    title_bn: a.titleBn,
    body_en: a.bodyEn,
    body_bn: a.bodyBn,
    review_date: a.reviewDate,
    published: a.published,
    owner_id: staff.userId,
  });
  if (error) {
    console.warn('kb: create failed', error.code);
    const values = typedValues(formData);
    if (error.code === '23505') return { error: 'Check the highlighted fields.', fieldErrors: { slug: 'An article with this web address already exists.' }, values };
    return { error: error.code === '42501' ? 'Only managers can create articles.' : 'The article could not be saved. Please try again.', values };
  }

  revalidatePath('/staff/knowledge');
  redirect(`/staff/knowledge/${a.slug}?saved=new`);
}

/**
 * Managers only. The web address (slug) is fixed after creation so links in
 * emails keep working. The database increments the version when the title,
 * text or category changes, and the audit trigger records which columns changed.
 */
export async function updateArticle(_prev: ArticleFormState, formData: FormData): Promise<ArticleFormState> {
  await requireRole('manager');
  const id = formData.get('id');
  if (typeof id !== 'string' || !UUID_RE.test(id)) return { error: 'This article could not be found. Go back and try again.' };
  const v = validate(formData);
  if (!v.ok) return v.state;
  const a = v.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('kb_articles')
    .update({
      category: a.category,
      title_en: a.titleEn,
      title_bn: a.titleBn,
      body_en: a.bodyEn,
      body_bn: a.bodyBn,
      review_date: a.reviewDate,
      published: a.published,
    })
    .eq('id', id)
    .select('slug')
    .maybeSingle();
  if (error || !data) {
    if (error) console.warn('kb: update failed', error.code);
    return {
      error: error?.code === '42501' || !data ? 'Only managers can edit articles.' : 'The article could not be saved. Please try again.',
      values: typedValues(formData),
    };
  }

  revalidatePath('/staff/knowledge');
  revalidatePath(`/staff/knowledge/${data.slug}`);
  redirect(`/staff/knowledge/${data.slug}?saved=edit`);
}

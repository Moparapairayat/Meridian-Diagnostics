// Knowledge Hub rules (SPEC 10). Pure helpers with no server imports, unit-tested.
import { z } from 'zod';

export const KB_CATEGORIES = ['test_preparation', 'sop', 'faq', 'policy'] as const;
export type KbCategory = (typeof KB_CATEGORIES)[number];

export const KB_CATEGORY_LABELS: Record<KbCategory, string> = {
  test_preparation: 'Test preparation',
  sop: 'Procedure (SOP)',
  faq: 'FAQ',
  policy: 'Policy',
};

export function isKbCategory(value: unknown): value is KbCategory {
  return typeof value === 'string' && (KB_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Cleans a Knowledge Hub search for an ILIKE filter. Keeps letters (any
 * script, with Bangla vowel signs), digits, spaces and hyphens, so the value
 * can never break the PostgREST filter syntax (commas, brackets, wildcards).
 * Returns null when fewer than 2 characters are left.
 */
export function kbSearchTerm(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .trim();
  return cleaned.length >= 2 ? cleaned : null;
}

/** The PostgREST `or` filter for a cleaned search term: title and body, both languages. */
export function kbSearchFilter(term: string): string {
  const p = `*${term}*`;
  return ['title_en', 'title_bn', 'body_en', 'body_bn'].map((c) => `${c}.ilike.${p}`).join(',');
}

/** Today's date in Dhaka as YYYY-MM-DD. */
export function dhakaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(now);
}

/** Both dates as YYYY-MM-DD (Asia/Dhaka). Overdue when the review date is before today. */
export function isReviewOverdue(reviewDate: string, today: string): boolean {
  return reviewDate < today;
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set(['new', 'edit']);

/** "Fasting before tests!" -> "fasting-before-tests" (English letters and digits only). */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n/g, '\n').trim())
    .pipe(z.string().min(min, `${label} is required.`).max(max, `${label} is too long (max ${max} characters).`));

/** Create/edit form for an article. Matches the kb_articles check constraints. */
export const kbArticleSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80, 'The web address is too long (max 80 characters).')
    .regex(SLUG_RE, 'Use lower-case English letters, digits and single hyphens, for example "x-ray-preparation".')
    .refine((s) => !RESERVED_SLUGS.has(s), 'This web address is reserved. Choose another.'),
  category: z.enum(KB_CATEGORIES, 'Choose a category.'),
  titleEn: text(2, 150, 'English title'),
  titleBn: text(2, 150, 'Bangla title'),
  bodyEn: text(1, 20000, 'English text'),
  bodyBn: text(1, 20000, 'Bangla text'),
  reviewDate: z.string().trim().refine(isRealDate, 'Enter a valid review date.'),
  published: z.boolean(),
});

export type KbArticleInput = z.infer<typeof kbArticleSchema>;

/** Reads the article form. Checkbox "published" is present only when ticked. */
export function readKbForm(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === 'string' ? v : '';
  };
  return kbArticleSchema.safeParse({
    slug: get('slug'),
    category: get('category'),
    titleEn: get('titleEn'),
    titleBn: get('titleBn'),
    bodyEn: get('bodyEn'),
    bodyBn: get('bodyBn'),
    reviewDate: get('reviewDate'),
    published: formData.get('published') === 'on',
  });
}

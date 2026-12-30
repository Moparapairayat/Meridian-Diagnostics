import Link from 'next/link';
import { BookOpenText, Plus, Search, SearchX } from 'lucide-react';
import { Alert, Badge, EmptyState, LinkButton, PageHeader, type Tone } from '@/components/ui/primitives';
import { buttonClass, inputClass } from '@/components/ui/styles';
import { formatDhakaDate } from '@/lib/format';
import { KB_CATEGORIES, KB_CATEGORY_LABELS, isReviewOverdue, type KbCategory } from '@/lib/knowledge/kb';
import { excerpt } from '@/lib/knowledge/markdown';
import type { KbListItem } from '@/lib/knowledge/data';

export const CATEGORY_TONE: Record<KbCategory, Tone> = {
  test_preparation: 'primary',
  sop: 'info',
  faq: 'neutral',
  policy: 'clay',
};

function listHref(q: { term?: string | null; category?: KbCategory | null }): string {
  const sp = new URLSearchParams();
  if (q.term) sp.set('q', q.term);
  if (q.category) sp.set('category', q.category);
  const s = sp.toString();
  return s ? `/staff/knowledge?${s}` : '/staff/knowledge';
}

/**
 * Knowledge Hub list (SPEC 10): search across both languages, category chips
 * and article cards with owner, version and review date. Works without
 * JavaScript: the search is a plain GET form.
 */
export function KnowledgeBrowser({
  items,
  term,
  rawQuery,
  category,
  today,
  canEdit,
  failed,
}: {
  items: KbListItem[];
  term: string | null;
  rawQuery: string;
  category: KbCategory | null;
  today: string;
  canEdit: boolean;
  failed: boolean;
}) {
  const overdue = items.filter((a) => isReviewOverdue(a.reviewDate, today)).length;
  const chips: { key: KbCategory | null; label: string }[] = [{ key: null, label: 'All' }, ...KB_CATEGORIES.map((c) => ({ key: c, label: KB_CATEGORY_LABELS[c] }))];

  return (
    <div>
      <PageHeader
        eyebrow="Reference"
        title="Knowledge Hub"
        description="Test preparation, procedures and policies in English and Bangla. One controlled copy of each, with an owner and a review date."
        actions={
          canEdit ? (
            <LinkButton href="/staff/knowledge/new" variant="primary">
              <Plus aria-hidden="true" />
              New article
            </LinkButton>
          ) : undefined
        }
      />

      <form method="get" action="/staff/knowledge" role="search" aria-label="Knowledge Hub" className="flex flex-col gap-2 sm:flex-row">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="kb-q" className="sr-only">
          Search articles
        </label>
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            id="kb-q"
            name="q"
            type="search"
            defaultValue={rawQuery}
            maxLength={60}
            placeholder="Search in English or Bangla, e.g. fasting, লেবেল"
            className={`${inputClass} pl-10`}
          />
        </div>
        <button type="submit" className={buttonClass({ variant: 'dark' })}>
          Search
        </button>
      </form>

      <nav aria-label="Categories" className="mt-4">
        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const active = c.key === category;
            return (
              <li key={c.label}>
                <Link
                  href={listHref({ term, category: c.key })}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium ring-1 transition-colors ${
                    active ? 'bg-primary text-white ring-primary' : 'bg-surface text-ink-2 ring-line-strong hover:bg-gold-soft hover:ring-brand-gold'
                  }`}
                >
                  {c.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="mt-5 mb-3 text-sm text-ink-muted" role="status">
        {items.length} {items.length === 1 ? 'article' : 'articles'}
        {term ? ` matching “${term}”` : ''}
        {overdue > 0 && (
          <>
            {' · '}
            <span className="font-semibold text-warning-fg">{overdue} review overdue</span>
          </>
        )}
      </p>

      {failed && <Alert tone="danger">The articles could not be loaded. Refresh the page to try again.</Alert>}

      {!failed && items.length === 0 && (
        <EmptyState
          icon={term ? SearchX : BookOpenText}
          title={term ? 'No articles match your search' : 'No articles yet'}
          description={term ? 'Try another word, or search in the other language.' : 'Managers can add the first article.'}
          action={
            term || category ? (
              <Link href="/staff/knowledge" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                Show all articles
              </Link>
            ) : undefined
          }
        />
      )}

      <ul className="grid gap-4 lg:grid-cols-2">
        {items.map((a) => {
          const late = isReviewOverdue(a.reviewDate, today);
          return (
            <li key={a.id} className="flex">
              <Link
                href={`/staff/knowledge/${a.slug}`}
                className="group flex w-full min-w-0 flex-col rounded-2xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] hover:border-brand-gold hover:shadow-sm"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone={CATEGORY_TONE[a.category]}>{KB_CATEGORY_LABELS[a.category]}</Badge>
                  {late && (
                    <Badge tone="warning" dot>
                      Review overdue
                    </Badge>
                  )}
                  {!a.published && <Badge tone="neutral">Draft</Badge>}
                </span>
                <span className="mt-3 block text-[1.05rem] leading-snug font-semibold text-ink group-hover:text-primary">{a.titleEn}</span>
                <span lang="bn" className="mt-0.5 block text-[0.95rem] text-ink-2">
                  {a.titleBn}
                </span>
                <span className="mt-2 line-clamp-2 block text-sm text-ink-muted">{excerpt(a.bodyEn)}</span>
                <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-4 text-xs text-ink-muted">
                  <span>Owner: {a.ownerName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Version {a.version}</span>
                  <span aria-hidden="true">·</span>
                  <span className={late ? 'font-semibold text-warning-fg' : ''}>Review by {formatDhakaDate(`${a.reviewDate}T12:00:00+06:00`)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

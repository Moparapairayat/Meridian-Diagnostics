import Link from 'next/link';
import { PencilLine } from 'lucide-react';
import { Markdown } from '@/components/staff/Markdown';
import { Alert, Badge, LinkButton, PageHeader } from '@/components/ui/primitives';
import { formatDhakaDate, formatDhakaDateTime } from '@/lib/format';
import { KB_CATEGORY_LABELS, isReviewOverdue } from '@/lib/knowledge/kb';
import type { KbArticle } from '@/lib/knowledge/data';
import { CATEGORY_TONE } from './KnowledgeBrowser';

function LangToggle({ slug, lang }: { slug: string; lang: 'en' | 'bn' }) {
  const opts = [
    { key: 'en' as const, label: 'English', href: `/staff/knowledge/${slug}` },
    { key: 'bn' as const, label: 'বাংলা', href: `/staff/knowledge/${slug}?lang=bn` },
  ];
  return (
    <nav aria-label="Article language" className="inline-flex rounded-full bg-sunken p-1 ring-1 ring-line">
      {opts.map((o) => (
        <Link
          key={o.key}
          href={o.href}
          lang={o.key}
          aria-current={o.key === lang ? 'true' : undefined}
          className={`inline-flex min-h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
            o.key === lang ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

/** One article with an English/Bangla toggle and its document-control details. */
export function ArticleView({
  article: a,
  lang,
  today,
  canEdit,
  saved,
}: {
  article: KbArticle;
  lang: 'en' | 'bn';
  today: string;
  canEdit: boolean;
  saved?: 'new' | 'edit';
}) {
  const late = isReviewOverdue(a.reviewDate, today);
  const title = lang === 'bn' ? a.titleBn : a.titleEn;
  const reviewText = formatDhakaDate(`${a.reviewDate}T12:00:00+06:00`);

  return (
    <div>
      <PageHeader
        back={{ href: '/staff/knowledge', label: 'Knowledge Hub' }}
        eyebrow={KB_CATEGORY_LABELS[a.category]}
        title={<span lang={lang}>{title}</span>}
        actions={
          <>
            <LangToggle slug={a.slug} lang={lang} />
            {canEdit && (
              <LinkButton href={`/staff/knowledge/${a.slug}/edit`} variant="secondary">
                <PencilLine aria-hidden="true" />
                Edit
              </LinkButton>
            )}
          </>
        }
      />

      <div className="space-y-3">
        {saved && <Alert tone="success">{saved === 'new' ? 'Article created.' : `Changes saved. This is now version ${a.version}.`}</Alert>}
        {late && (
          <Alert tone="warning" title="Review overdue">
            This article was due for review on {reviewText}. Follow it, but tell the owner ({a.ownerName}) if anything has changed.
          </Alert>
        )}
        {!a.published && <Alert tone="info">Draft: only managers can see this article until it is published.</Alert>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
          <Markdown source={lang === 'bn' ? a.bodyBn : a.bodyEn} lang={lang} />
        </article>

        <aside aria-labelledby="doc-control" className="h-fit rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <h2 id="doc-control" className="text-sm font-semibold text-ink">
            Document control
          </h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium text-ink-muted">Owner</dt>
              <dd className="font-semibold text-ink">{a.ownerName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Version</dt>
              <dd className="font-semibold text-ink">{a.version}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Last updated</dt>
              <dd className="font-semibold text-ink">{formatDhakaDateTime(a.updatedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Next review</dt>
              <dd className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {reviewText}
                {late && (
                  <Badge tone="warning" dot>
                    Overdue
                  </Badge>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Category</dt>
              <dd>
                <Badge tone={CATEGORY_TONE[a.category]}>{KB_CATEGORY_LABELS[a.category]}</Badge>
              </dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">Printed copies are not controlled. Always check here for the current version.</p>
        </aside>
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useActionState, useRef } from 'react';
import { Alert, Field, fieldAria } from '@/components/ui/primitives';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { buttonClass, checkboxClass, inputClass } from '@/components/ui/styles';
import { KB_CATEGORIES, KB_CATEGORY_LABELS, slugify } from '@/lib/knowledge/kb';
import type { ArticleFormState, ArticleFormValues } from './actions';

const FORMAT_HINT = 'Formatting: "## " for a heading, "- " for a bullet, "1. " for a step, **bold** for emphasis.';

/** Create or edit an article (managers only). English and Bangla are both required. */
export function ArticleForm({
  action,
  initial,
  cancelHref,
  minReviewDate,
}: {
  action: (prev: ArticleFormState, formData: FormData) => Promise<ArticleFormState>;
  initial: ArticleFormValues;
  cancelHref: string;
  minReviewDate: string;
}) {
  const [state, formAction] = useActionState<ArticleFormState, FormData>(action, {});
  const isEdit = Boolean(initial.id);
  const slugRef = useRef<HTMLInputElement>(null);
  const slugTouched = useRef(isEdit);
  const fe = state.fieldErrors ?? {};
  // After a failed save React resets the form to these defaults, so the typed text is kept.
  const v = { ...initial, ...state.values };

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {state.error && <Alert tone="danger">{state.error}</Alert>}
      {isEdit && <input type="hidden" name="id" value={initial.id} />}

      <fieldset className="grid gap-5 rounded-lg border border-line bg-surface p-5 shadow-xs sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold text-ink">About this article</legend>
        <Field label="English title" htmlFor="titleEn" error={fe.titleEn}>
          <input
            id="titleEn"
            name="titleEn"
            required
            maxLength={150}
            defaultValue={v.titleEn}
            onChange={(e) => {
              if (!slugTouched.current && slugRef.current) slugRef.current.value = slugify(e.target.value);
            }}
            className={inputClass}
            {...fieldAria('titleEn', { error: fe.titleEn })}
          />
        </Field>
        <Field label="Bangla title" htmlFor="titleBn" error={fe.titleBn}>
          <input id="titleBn" name="titleBn" lang="bn" required maxLength={150} defaultValue={v.titleBn} className={inputClass} {...fieldAria('titleBn', { error: fe.titleBn })} />
        </Field>
        <Field
          label="Web address"
          htmlFor="slug"
          hint={isEdit ? 'Fixed after creation, so links in emails keep working.' : 'Filled in from the English title. Lower-case letters, digits and hyphens.'}
          error={fe.slug}
        >
          <input
            id="slug"
            name="slug"
            required
            maxLength={80}
            ref={slugRef}
            readOnly={isEdit}
            defaultValue={v.slug}
            onChange={() => {
              slugTouched.current = true;
            }}
            spellCheck={false}
            autoCapitalize="none"
            className={`${inputClass} font-mono text-[0.95rem] read-only:bg-sunken read-only:text-ink-2`}
            {...fieldAria('slug', { hint: true, error: fe.slug })}
          />
        </Field>
        <Field label="Category" htmlFor="category" error={fe.category}>
          <select id="category" name="category" defaultValue={v.category} className={inputClass} {...fieldAria('category', { error: fe.category })}>
            {KB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {KB_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Next review date" htmlFor="reviewDate" hint="The article shows “Review overdue” after this date." error={fe.reviewDate}>
          <input
            id="reviewDate"
            name="reviewDate"
            type="date"
            required
            min={minReviewDate}
            defaultValue={v.reviewDate}
            className={inputClass}
            {...fieldAria('reviewDate', { hint: true, error: fe.reviewDate })}
          />
        </Field>
        <div className="flex items-end">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" name="published" defaultChecked={v.published} className={checkboxClass} />
            Published (visible to all staff)
          </label>
        </div>
      </fieldset>

      <div className="grid gap-5 lg:grid-cols-2">
        <Field label="English text" htmlFor="bodyEn" hint={FORMAT_HINT} error={fe.bodyEn}>
          <textarea
            id="bodyEn"
            name="bodyEn"
            required
            rows={16}
            maxLength={20000}
            defaultValue={v.bodyEn}
            className={`${inputClass} font-mono text-[0.9rem] leading-relaxed`}
            {...fieldAria('bodyEn', { hint: true, error: fe.bodyEn })}
          />
        </Field>
        <Field label="Bangla text" htmlFor="bodyBn" hint="Same structure as the English text." error={fe.bodyBn}>
          <textarea
            id="bodyBn"
            name="bodyBn"
            lang="bn"
            required
            rows={16}
            maxLength={20000}
            defaultValue={v.bodyBn}
            className={`${inputClass} leading-relaxed`}
            {...fieldAria('bodyBn', { hint: true, error: fe.bodyBn })}
          />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Link href={cancelHref} className={buttonClass({ variant: 'secondary', size: 'lg' })}>
          Cancel
        </Link>
        <div className="sm:w-56">
          <SubmitButton pendingText="Saving…">{isEdit ? 'Save changes' : 'Create article'}</SubmitButton>
        </div>
      </div>
      {isEdit && <p className="text-sm text-ink-muted">Saving a change to the title, text or category creates a new version. Every change is written to the audit log.</p>}
    </form>
  );
}

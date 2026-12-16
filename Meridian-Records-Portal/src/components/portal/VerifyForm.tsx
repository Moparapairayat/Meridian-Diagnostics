import { ArrowRight } from 'lucide-react';
import { t, type Lang } from '@/lib/i18n';

/** Plain GET form: /verify?code=... redirects to /verify/<code>. Works without JavaScript. */
export function VerifyForm({ lang, defaultValue }: { lang: Lang; defaultValue?: string }) {
  return (
    <form action="/verify" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <label htmlFor="verify-code" className="text-sm font-medium text-ink">
          {t(lang, 'verify.anotherLabel')}
        </label>
        <input
          id="verify-code"
          name="code"
          required
          minLength={10}
          maxLength={11}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          defaultValue={defaultValue}
          placeholder="ABCDE-23456"
          className="mt-1.5 h-12 w-full rounded-lg border border-line-strong bg-surface px-3.5 font-mono text-lg tracking-[0.12em] text-ink uppercase placeholder:text-ink-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/25 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-semibold text-canvas hover:bg-ink/90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {t(lang, 'verify.anotherButton')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </form>
  );
}

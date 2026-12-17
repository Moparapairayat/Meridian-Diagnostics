import { t, type Lang } from '@/lib/i18n';

/**
 * SPEC 7.6: "Demo – synthetic data only" stays visible on every page. It sits
 * above every layout (not sticky, because the staff and portal headers are)
 * and is hidden only when printing barcode labels.
 */
export function DemoBanner({ lang }: { lang: Lang }) {
  return (
    <div className="bg-ink text-white print:hidden">
      <p className="mx-auto flex min-h-7 max-w-7xl items-center justify-center gap-2 px-4 py-1 text-center text-[0.8125rem] leading-tight font-medium">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand-gold" />
        {t(lang, 'demo.banner')}
      </p>
    </div>
  );
}

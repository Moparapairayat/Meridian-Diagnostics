import Link from 'next/link';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ArrowRight, BriefcaseMedical, ClipboardList, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { chipLinkClass } from '@/components/ui/styles';
import type { Lang } from '@/lib/i18n';

export function PortalHeader({ lang, children }: { lang: Lang; children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-7">
      <Link href="/portal" className="rounded-lg" aria-label="Meridian Diagnostics, patient portal">
        <Logo priority />
      </Link>
      <div className="flex items-center gap-2">
        {children}
        <LanguageToggle lang={lang} />
      </div>
    </header>
  );
}

/** Quiet footer for public pages: privacy and the staff entrance. */
export function PublicFooter({ privacy, staff, preparation }: { privacy: string; staff: string; preparation?: string }) {
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-6 text-sm text-ink-muted sm:px-8">
      <span>© Meridian Diagnostics (Demo)</span>
      <nav aria-label="Footer" className="flex flex-wrap gap-2">
        {preparation && (
          <Link href="/portal/preparation" className={chipLinkClass}>
            <ClipboardList aria-hidden="true" className="text-primary" />
            {preparation}
          </Link>
        )}
        <Link href="/privacy" className={chipLinkClass}>
          <ShieldCheck aria-hidden="true" className="text-primary" />
          {privacy}
        </Link>
        <Link href="/login" className={`group ${chipLinkClass}`}>
          <BriefcaseMedical aria-hidden="true" className="text-primary" />
          {staff}
          <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </nav>
    </footer>
  );
}

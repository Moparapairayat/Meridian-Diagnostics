import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { SessionTimer } from '@/components/portal/SessionTimer';
import { Logo } from '@/components/ui/Logo';
import { t, type Lang, type MessageKey } from '@/lib/i18n';

type Active = 'reports' | 'profile';

const NAV: { key: Active | 'prep'; href: string; label: MessageKey }[] = [
  { key: 'reports', href: '/portal/reports', label: 'portal.navReports' },
  { key: 'profile', href: '/portal/profile', label: 'portal.navProfile' },
  { key: 'prep', href: '/portal/preparation', label: 'portal.navPrep' },
];

/** Two letters for the avatar, e.g. "Sajid Uddin" -> "SU". */
export const avatarLetters = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

function NavLinks({ lang, active, className, itemClass }: { lang: Lang; active: Active; className: string; itemClass: (current: boolean) => string }) {
  return (
    <ul className={className}>
      {NAV.map(({ key, href, label }) => {
        const current = key === active;
        return (
          <li key={key} className="shrink-0">
            <Link href={href} aria-current={current ? 'page' : undefined} className={itemClass(current)}>
              {t(lang, label)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Signed-in patient layout: one quiet top bar (no sidebar: patients visit
 * rarely, mostly on phones, and only need three pages) and a single column.
 */
export function PortalShell({
  lang,
  active,
  patient,
  children,
}: {
  lang: Lang;
  active: Active;
  patient: { full_name: string; patient_code: string; sessionExpiresAt: number };
  children: React.ReactNode;
}) {
  const firstName = patient.full_name.split(' ')[0];
  const timer = (
    <SessionTimer
      expiresAt={patient.sessionExpiresAt}
      locale={lang === 'bn' ? 'bn-BD' : 'en-GB'}
      labels={{
        left: t(lang, 'portal.sessionLeft'),
        short: t(lang, 'portal.sessionMin'),
        title: t(lang, 'portal.sessionTimer'),
        ending: t(lang, 'portal.sessionEnding'),
      }}
    />
  );

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/75">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-6 px-4 sm:px-6">
          <Link href="/portal/reports" className="shrink-0 rounded-lg" aria-label="Meridian Diagnostics, patient portal">
            <Logo className="h-9 w-auto" />
          </Link>

          <nav aria-label={t(lang, 'portal.navLabel')} className="hidden h-full md:block">
            <NavLinks
              lang={lang}
              active={active}
              className="flex h-full items-stretch gap-1"
              itemClass={(current) =>
                `flex h-full items-center border-b-2 px-3 text-sm transition-colors ${current ? 'border-primary font-semibold text-ink' : 'border-transparent font-medium text-ink-muted hover:text-ink'}`
              }
            />
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">{timer}</div>
            <LanguageToggle lang={lang} />
            <span className="hidden h-6 w-px bg-line lg:block" aria-hidden="true" />
            <span className="hidden items-center gap-2 lg:flex">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-ink text-[0.7rem] font-semibold text-canvas">
                {avatarLetters(patient.full_name)}
              </span>
              <span className="max-w-32 truncate text-sm font-medium text-ink">{firstName}</span>
            </span>
            <form action="/portal/logout" method="post">
              <button
                type="submit"
                className="inline-flex size-9 items-center justify-center gap-2 rounded-full text-ink-2 hover:bg-sunken hover:text-ink lg:w-auto lg:px-3 lg:text-sm lg:font-medium"
              >
                <LogOut aria-hidden="true" className="size-[18px]" />
                <span className="sr-only lg:not-sr-only">{t(lang, 'portal.logout')}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Phones: tabs and the timer on a second row */}
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 border-t border-line/70 px-2 md:hidden">
          <nav aria-label={t(lang, 'portal.navLabel')} className="min-w-0 overflow-x-auto">
            <NavLinks
              lang={lang}
              active={active}
              className="flex"
              itemClass={(current) =>
                `flex min-h-11 items-center border-b-2 px-3 text-sm whitespace-nowrap ${current ? 'border-primary font-semibold text-ink' : 'border-transparent font-medium text-ink-muted'}`
              }
            />
          </nav>
          <div className="shrink-0 sm:hidden">{timer}</div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-28 sm:px-6 md:pb-16 lg:pt-12">
        {children}
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-6 text-xs text-ink-muted sm:px-6">
        <span>© Meridian Diagnostics (Demo)</span>
        <Link href="/privacy" className="hover:text-ink hover:underline">
          {t(lang, 'portal.navPrivacy')}
        </Link>
      </footer>
    </div>
  );
}

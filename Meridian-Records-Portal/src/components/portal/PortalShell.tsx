import Link from 'next/link';
import { ClipboardList, FileText, LockKeyhole, LogOut, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Logo } from '@/components/ui/Logo';
import { t, type Lang, type MessageKey } from '@/lib/i18n';

type Active = 'reports' | 'profile';

/** Two letters for the avatar, e.g. "Sajid Uddin" -> "SU". */
const avatarLetters = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const NAV: { key: Active | 'prep' | 'privacy'; href: string; label: MessageKey; icon: LucideIcon }[] = [
  { key: 'reports', href: '/portal/reports', label: 'portal.navReports', icon: FileText },
  { key: 'profile', href: '/portal/profile', label: 'portal.navProfile', icon: UserRound },
  { key: 'prep', href: '/portal/preparation', label: 'portal.navPrep', icon: ClipboardList },
  { key: 'privacy', href: '/privacy', label: 'portal.navPrivacy', icon: ShieldCheck },
];

function LogoutButton({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  return (
    <form action="/portal/logout" method="post">
      <button
        type="submit"
        className={
          compact
            ? 'grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-2 hover:bg-sunken hover:text-ink'
            : 'flex min-h-10 w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-ink-2 hover:bg-sunken hover:text-ink'
        }
      >
        <LogOut aria-hidden="true" className="size-[18px] shrink-0" />
        <span className={compact ? 'sr-only' : ''}>{t(lang, 'portal.logout')}</span>
      </button>
    </form>
  );
}

/** Dashboard layout for signed-in patients: sidebar on large screens, tabs on phones. */
export function PortalShell({
  lang,
  active,
  patient,
  children,
}: {
  lang: Lang;
  active: Active;
  patient: { full_name: string; patient_code: string };
  children: React.ReactNode;
}) {
  const firstName = patient.full_name.split(' ')[0];
  const current = NAV.find((n) => n.key === active)!;

  return (
    <div className="flex min-h-dvh flex-1">
      {/* Sidebar (lg+) */}
      <div className="hidden w-60 shrink-0 border-r border-line bg-surface lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col px-3 pb-4">
          <div className="-mx-3 flex h-16 items-center border-b border-line px-5">
            <Link href="/portal/reports" className="rounded-lg" aria-label="Meridian Diagnostics, patient portal">
              <Logo className="h-10 w-auto" />
            </Link>
          </div>

          <nav aria-label={t(lang, 'portal.navLabel')} className="mt-4 flex-1">
            <ul className="space-y-0.5">
              {NAV.map(({ key, href, label, icon: Icon }) => {
                const isCurrent = key === active;
                return (
                  <li key={key}>
                    <Link
                      href={href}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex min-h-10 items-center gap-3 rounded-lg border-l-[3px] px-3 text-sm transition-colors ${
                        isCurrent
                          ? 'border-primary bg-primary-soft/60 font-semibold text-ink'
                          : 'border-transparent font-medium text-ink-2 hover:bg-sunken hover:text-ink'
                      }`}
                    >
                      <Icon aria-hidden="true" className={`size-[18px] shrink-0 ${isCurrent ? 'text-primary' : ''}`} />
                      {t(lang, label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-line pt-3">
            <p className="flex items-start gap-2 px-3 pb-2 text-xs text-ink-muted">
              <LockKeyhole aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {t(lang, 'portal.sessionShort')}
            </p>
            <LogoutButton lang={lang} />
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-10 border-b border-line bg-surface">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link href="/portal/reports" className="rounded-lg lg:hidden" aria-label="Meridian Diagnostics, patient portal">
              <Logo className="h-9 w-auto" />
            </Link>
            <p className="hidden text-sm lg:block">
              <span className="text-ink-muted">{t(lang, 'portal.title')}</span>
              <span aria-hidden="true" className="mx-2 text-line-strong">
                /
              </span>
              <span className="font-medium text-ink">{t(lang, current.label)}</span>
            </p>
            <div className="flex items-center gap-3">
              <LanguageToggle lang={lang} />
              <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-fg">
                  {avatarLetters(patient.full_name)}
                </span>
                <span className="leading-tight">
                  <span className="block max-w-40 truncate text-sm font-semibold text-ink">{firstName}</span>
                  <span className="tabular block font-mono text-xs text-ink-muted">{patient.patient_code}</span>
                </span>
              </div>
              <div className="lg:hidden">
                <LogoutButton lang={lang} compact />
              </div>
            </div>
          </div>
          {/* Tabs (below lg) */}
          <nav aria-label={t(lang, 'portal.navLabel')} className="border-t border-line lg:hidden">
            <ul className="flex overflow-x-auto px-2 sm:px-4">
              {NAV.filter((n) => n.key !== 'privacy').map(({ key, href, label }) => {
                const isCurrent = key === active;
                return (
                  <li key={key} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex min-h-11 items-center border-b-2 px-3 text-sm whitespace-nowrap ${
                        isCurrent ? 'border-primary font-semibold text-ink' : 'border-transparent font-medium text-ink-muted hover:text-ink'
                      }`}
                    >
                      {t(lang, label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-10">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-5xl px-4 py-6 text-xs text-ink-muted sm:px-6 lg:px-8">© Meridian Diagnostics (Demo)</footer>
      </div>
    </div>
  );
}

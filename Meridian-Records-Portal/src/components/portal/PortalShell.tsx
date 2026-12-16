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

  return (
    <div className="flex min-h-dvh flex-1">
      {/* Sidebar (lg+) */}
      <div className="hidden w-64 shrink-0 border-r border-line bg-surface lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col px-4 pb-5">
          <div className="-mx-4 flex h-18 items-center border-b border-line px-5">
            <Link href="/portal/reports" className="rounded-lg" aria-label="Meridian Diagnostics, patient portal">
              <Logo className="h-11 w-auto" />
            </Link>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-[14px] bg-sunken/70 p-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-fg">
              {avatarLetters(patient.full_name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink">{firstName}</span>
              <span className="tabular block font-mono text-xs text-ink-muted">{patient.patient_code}</span>
            </span>
          </div>

          <nav aria-label={t(lang, 'portal.navLabel')} className="mt-5 flex-1">
            <ul className="space-y-1">
              {NAV.map(({ key, href, label, icon: Icon }) => {
                const current = key === active;
                return (
                  <li key={key}>
                    <Link
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors ${
                        current ? 'bg-primary-soft text-primary-ink' : 'text-ink-2 hover:bg-sunken hover:text-ink'
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                      {t(lang, label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="rounded-[14px] border border-line p-3 text-xs text-ink-2">
            <p className="flex items-center gap-1.5 font-semibold text-success">
              <LockKeyhole aria-hidden="true" className="size-3.5" />
              {t(lang, 'portal.secureSession')}
            </p>
            <p className="mt-1">{t(lang, 'portal.sessionShort')}</p>
          </div>
          <div className="mt-2">
            <LogoutButton lang={lang} />
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-10 border-b border-line bg-canvas/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-5 sm:px-8 lg:h-18">
            <Link href="/portal/reports" className="rounded-lg lg:hidden" aria-label="Meridian Diagnostics, patient portal">
              <Logo className="h-9 w-auto" />
            </Link>
            <p className="hidden text-sm text-ink-muted lg:block">{t(lang, 'portal.title')}</p>
            <div className="flex items-center gap-2">
              <LanguageToggle lang={lang} />
              <div className="lg:hidden">
                <LogoutButton lang={lang} compact />
              </div>
            </div>
          </div>
          {/* Tabs (below lg) */}
          <nav aria-label={t(lang, 'portal.navLabel')} className="lg:hidden">
            <ul className="flex gap-1 overflow-x-auto px-3 pb-2 sm:px-6">
              {NAV.filter((n) => n.key !== 'privacy').map(({ key, href, label, icon: Icon }) => {
                const current = key === active;
                return (
                  <li key={key} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium whitespace-nowrap ${
                        current ? 'bg-primary text-primary-fg' : 'text-ink-2 hover:bg-sunken'
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      {t(lang, label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <main id="main" tabIndex={-1} className="w-full max-w-6xl flex-1 px-5 pt-6 pb-16 sm:px-8 lg:pt-8">
          {children}
        </main>

        <footer className="border-t border-line px-5 py-5 text-sm text-ink-muted sm:px-8">© Meridian Diagnostics (Demo)</footer>
      </div>
    </div>
  );
}

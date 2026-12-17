'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpenText,
  ChartBar,
  Flask,
  Lifebuoy,
  MagnifyingGlass,
  Scroll,
  ShieldCheck,
  SignOut,
  SquaresFour,
  Stethoscope,
  TestTube,
  UserPlus,
  type Icon as PhosphorIcon,
} from '@phosphor-icons/react';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import type { NavItem } from '@/lib/auth/roles';

const ICONS: Record<string, PhosphorIcon> = {
  '/staff': SquaresFour,
  '/staff/register': UserPlus,
  '/staff/search': MagnifyingGlass,
  '/staff/collection': TestTube,
  '/staff/lab': Flask,
  '/staff/review': Stethoscope,
  '/staff/knowledge': BookOpenText,
  '/staff/dashboard': ChartBar,
  '/staff/audit': Scroll,
};

export interface ShellUser {
  fullName: string;
  roleLabel: string;
  branchName: string;
  branchCode: string;
}

function initialsOf(name: string): string {
  return name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/** Workflow screens first, then reference screens below a divider. */
function splitNav(items: readonly NavItem[]) {
  const reference = new Set(['/staff/search', '/staff/knowledge']);
  return {
    work: [{ href: '/staff', label: 'Dashboard', description: '' }, ...items.filter((i) => !reference.has(i.href))],
    reference: items.filter((i) => reference.has(i.href)),
  };
}

function NavLinks({ items, counts = {}, onNavigate }: { items: readonly NavItem[]; counts?: Record<string, number>; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/staff' ? pathname === '/staff' : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.href] ?? SquaresFour;
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`group flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-[0.95rem] font-medium transition-colors ${
                active ? 'bg-primary text-white shadow-sm' : 'text-ink-2 hover:bg-primary-soft hover:text-ink'
              }`}
            >
              <Icon
                aria-hidden="true"
                size={20}
                weight={active ? 'fill' : 'duotone'}
                className={`shrink-0 ${active ? 'text-white' : 'text-primary/80 group-hover:text-primary'}`}
              />
              {item.label}
              {counts[item.href] ? (
                <span
                  className={`tabular ml-auto grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs font-bold ${
                    active ? 'bg-white text-primary-ink' : 'bg-brand-gold text-ink'
                  }`}
                >
                  {counts[item.href]}
                  <span className="sr-only"> waiting</span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <p className="mb-2 px-3.5 text-xs font-semibold tracking-wide text-ink-muted">{title}</p>
      {children}
    </div>
  );
}

function SidebarBody({ items, user, counts, onNavigate }: { items: readonly NavItem[]; user: ShellUser; counts: Record<string, number>; onNavigate?: () => void }) {
  const { work, reference } = splitNav(items);
  return (
    <>
      <nav aria-label="Staff" className="flex-1 overflow-y-auto">
        <NavSection title="General">
          <NavLinks items={work.slice(0, 1)} counts={counts} onNavigate={onNavigate} />
        </NavSection>
        <NavSection title="Work">
          <NavLinks items={work.slice(1)} counts={counts} onNavigate={onNavigate} />
        </NavSection>
        {reference.length > 0 && (
          <NavSection title="Reference">
            <NavLinks items={reference} counts={counts} onNavigate={onNavigate} />
          </NavSection>
        )}
      </nav>
      <div className="space-y-3 pb-3">
        <Link
          href="/staff/knowledge"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-brand-gold hover:bg-gold-soft/60"
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-linear-145 from-[#fbd56a] to-[#df9414] text-white shadow-[0_6px_14px_-4px_rgb(223_148_20/0.55)]"
          >
            <Lifebuoy size={20} weight="duotone" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-sm font-semibold text-ink">Need help?</span>
            <span className="block text-xs text-ink-muted">Procedures in the Knowledge Hub</span>
          </span>
        </Link>
        <div className="relative overflow-hidden rounded-xl bg-linear-160 from-primary-soft to-[#d3ebe8] px-4 py-3.5">
          <ShieldCheck aria-hidden="true" size={80} weight="duotone" className="absolute -top-2 -right-3 text-primary/25" />
          <p className="relative text-sm font-semibold text-ink">Secure by design</p>
          <p className="relative mt-0.5 text-xs text-ink-2">Every record you open is written to the audit log.</p>
        </div>
      </div>
      <div className="border-t border-line pt-3">
        <p className="px-3.5 text-xs text-ink-muted">{user.branchName} branch · signs out after 15 minutes idle</p>
        <form action="/auth/signout" method="post" className="mt-2">
          <button
            type="submit"
            className="group flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-[0.95rem] font-medium text-ink-2 transition-colors hover:bg-danger-bg hover:text-danger"
          >
            <SignOut aria-hidden="true" size={20} weight="duotone" className="text-ink-muted group-hover:text-danger" />
            Log out
          </button>
        </form>
      </div>
    </>
  );
}

const today = () =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

/**
 * Staff frame: white sidebar (desktop) or slide-over menu (phone), a top bar
 * with search, date and the signed-in person, then the page.
 */
function firstName(full: string): string {
  return /^Dr\.?\s/i.test(full) ? full.split(/\s+/).slice(0, 2).join(' ') : full.split(/\s+/)[0];
}

export function StaffShell({
  items,
  user,
  counts = {},
  action,
  children,
}: {
  items: readonly NavItem[];
  user: ShellUser;
  counts?: Record<string, number>;
  /** The role's main task, shown as a button in the top bar. */
  action?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [date] = useState(today);
  const canSearch = items.some((i) => i.href === '/staff/search');
  // Bell: orders waiting in this role's work screen (only roles that have one).
  const queueItem = items.find((i) => counts[i.href] !== undefined);
  const waiting = queueItem ? counts[queueItem.href] : 0;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const trigger = menuButton.current;
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'Tab' && panel.current) {
        const focusable = [...panel.current.querySelectorAll<HTMLElement>('a, button')];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      (previous ?? trigger)?.focus();
    };
  }, [open]);

  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col border-r border-line-strong/70 bg-surface px-5 pb-6 lg:flex print:hidden">
        <Link href="/staff" className="-mx-5 mb-6 flex h-18 shrink-0 items-center border-b border-line-strong/70 px-6.5">
          <Logo className="h-12 w-auto" />
        </Link>
        <SidebarBody items={items} user={user} counts={counts} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-18 items-center gap-4 border-b border-line-strong/70 bg-surface/90 px-4 backdrop-blur sm:px-6 lg:px-10 print:hidden">
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="staff-drawer"
            aria-label="Open menu"
            className="grid size-11 place-items-center rounded-md border border-line-strong text-ink lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <Link href="/staff" className="rounded-lg lg:hidden">
            <Logo className="h-9 w-auto" />
          </Link>

          <div className="hidden shrink-0 leading-tight lg:block">
            <p className="truncate text-lg font-semibold text-ink">
              Hello, {firstName(user.fullName)} <span aria-hidden="true">👋</span>
            </p>
            <p className="truncate text-xs text-ink-muted">Meridian staff workspace</p>
          </div>

          {canSearch && (
            <Link
              href="/staff/search"
              className="mx-auto hidden min-h-11 w-full max-w-sm min-w-0 items-center gap-2.5 rounded-full border border-line bg-canvas px-4 text-sm text-ink-muted transition-colors hover:border-brand-gold hover:bg-gold-soft/60 hover:text-ink-2 md:flex"
            >
              <Search aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">Search patients by ID, phone or name…</span>
            </Link>
          )}

          <div className="ml-auto flex items-center gap-3">
            {action && (
              <Link
                href={action.href}
                className="hidden min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-brand-gold hover:text-ink xl:inline-flex"
              >
                {action.label}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
            {queueItem && (
              <Link
                href={queueItem.href}
                aria-label={`${waiting} waiting in ${queueItem.label}`}
                className="relative grid size-10 place-items-center rounded-full text-ink-2 ring-1 ring-line transition-colors hover:bg-gold-soft hover:text-ink hover:ring-brand-gold"
              >
                <Bell aria-hidden="true" size={20} weight="duotone" />
                {waiting > 0 && (
                  <span
                    aria-hidden="true"
                    className="tabular absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-brand-gold px-1 text-[0.7rem] font-bold text-ink ring-2 ring-surface"
                  >
                    {waiting}
                  </span>
                )}
              </Link>
            )}
            <span suppressHydrationWarning className="hidden rounded-full bg-canvas px-3 py-1.5 text-xs font-medium text-ink-2 ring-1 ring-line 2xl:inline-flex">
              {date} · Dhaka
            </span>
            <span className="flex items-center gap-2.5">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-gold-soft text-sm font-bold text-gold-ink ring-2 ring-brand-gold/60">
                {initialsOf(user.fullName)}
              </span>
              <span className="hidden leading-tight xl:block">
                <span className="block text-sm font-semibold whitespace-nowrap text-ink">{user.fullName}</span>
                <span className="block text-xs text-ink-muted">
                  {user.roleLabel} · <span className="sr-only">Branch: </span>
                  {user.branchCode}
                </span>
              </span>
            </span>
          </div>
        </header>

        {children}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Staff menu" id="staff-drawer">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]"
          />
          <div ref={panel} className="relative flex h-full w-[85%] max-w-xs animate-slide-in flex-col bg-surface px-5 py-6 shadow-lg">
            <div className="mb-7 flex items-center justify-between">
              <Logo className="h-10 w-auto" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center rounded-md text-ink-2 hover:bg-sunken"
                aria-label="Close menu"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <SidebarBody items={items} user={user} counts={counts} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

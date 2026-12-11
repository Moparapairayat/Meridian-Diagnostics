'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChartColumn,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Search,
  Stethoscope,
  TestTubeDiagonal,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import type { NavItem } from '@/lib/auth/roles';

const ICONS: Record<string, LucideIcon> = {
  '/staff': LayoutDashboard,
  '/staff/register': UserPlus,
  '/staff/search': Search,
  '/staff/collection': TestTubeDiagonal,
  '/staff/lab': FlaskConical,
  '/staff/review': Stethoscope,
  '/staff/knowledge': BookOpen,
  '/staff/dashboard': ChartColumn,
  '/staff/audit': ScrollText,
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
    work: [{ href: '/staff', label: 'Overview', description: '' }, ...items.filter((i) => !reference.has(i.href))],
    reference: items.filter((i) => reference.has(i.href)),
  };
}

function NavLinks({ items, onNavigate }: { items: readonly NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/staff' ? pathname === '/staff' : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.href] ?? LayoutDashboard;
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`group flex min-h-11 items-center gap-3 rounded-md px-3.5 text-[0.95rem] font-medium transition-colors ${
                active ? 'bg-primary text-white shadow-sm' : 'text-ink-2 hover:bg-canvas hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" className={`size-[1.15rem] shrink-0 ${active ? 'text-white' : 'text-ink-muted group-hover:text-primary'}`} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SidebarBody({ items, user, onNavigate }: { items: readonly NavItem[]; user: ShellUser; onNavigate?: () => void }) {
  const { work, reference } = splitNav(items);
  return (
    <>
      <nav aria-label="Staff" className="flex-1 overflow-y-auto">
        <NavLinks items={work} onNavigate={onNavigate} />
        {reference.length > 0 && (
          <>
            <hr className="my-5 border-line" />
            <NavLinks items={reference} onNavigate={onNavigate} />
          </>
        )}
      </nav>
      <div className="rounded-lg border border-[#cfe3e1] bg-primary-soft/60 p-4">
        <p className="text-sm font-semibold text-ink">{user.branchName} branch</p>
        <p className="mt-0.5 text-xs text-ink-2">Signed in as {user.roleLabel.toLowerCase()}. Sessions end after 15 minutes idle.</p>
        <form action="/auth/signout" method="post" className="mt-3">
          <button
            type="submit"
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-surface text-sm font-semibold text-ink-2 shadow-xs ring-1 ring-line transition-colors hover:text-ink hover:ring-line-strong"
          >
            <LogOut aria-hidden="true" className="size-4" />
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

const today = () =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date());

/**
 * Staff frame: white sidebar (desktop) or slide-over menu (phone), a top bar
 * with search, date and the signed-in person, then the page.
 */
export function StaffShell({ items, user, children }: { items: readonly NavItem[]; user: ShellUser; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [date] = useState(today);
  const canSearch = items.some((i) => i.href === '/staff/search');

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
      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col border-r border-line bg-surface px-5 py-6 lg:flex print:hidden">
        <Link href="/staff" className="mb-8 rounded-lg px-1.5">
          <Logo className="h-12 w-auto" />
        </Link>
        <SidebarBody items={items} user={user} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6 lg:px-10 print:hidden">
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

          {canSearch && (
            <Link
              href="/staff/search"
              className="hidden min-h-11 max-w-md flex-1 items-center gap-2.5 rounded-md border border-line bg-canvas px-3.5 text-sm text-ink-muted transition-colors hover:border-line-strong hover:text-ink-2 md:flex"
            >
              <Search aria-hidden="true" className="size-4" />
              Search patients by ID, phone or name…
            </Link>
          )}

          <div className="ml-auto flex items-center gap-3">
            <span suppressHydrationWarning className="hidden rounded-full bg-canvas px-3 py-1.5 text-xs font-medium text-ink-2 ring-1 ring-line sm:inline-flex">
              {date} · Dhaka
            </span>
            <span className="flex items-center gap-2.5">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-primary-soft text-sm font-bold text-primary-ink ring-2 ring-surface">
                {initialsOf(user.fullName)}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-semibold text-ink">{user.fullName}</span>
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
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" />
          <div ref={panel} className="relative flex h-full w-[85%] max-w-xs animate-slide-in flex-col bg-surface px-5 py-6 shadow-lg">
            <div className="mb-7 flex items-center justify-between">
              <Logo className="h-10 w-auto" />
              <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-md text-ink-2 hover:bg-sunken" aria-label="Close menu">
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <SidebarBody items={items} user={user} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const SESSION_MS = 15 * 60 * 1000;
const WARN_MS = 2 * 60 * 1000;

/**
 * Small ring that shows how many minutes are left in the portal session.
 * The server still enforces the expiry; this only makes it visible and
 * returns the patient to the login page when time is up.
 */
export function SessionTimer({
  expiresAt,
  locale,
  labels,
}: {
  expiresAt: number;
  locale: string;
  labels: { left: string; short: string; title: string; ending: string };
}) {
  // Starts empty so the server and first client render match; the clock is read after mount.
  const [remaining, setRemaining] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      const left = expiresAt - Date.now();
      setRemaining(left);
      if (left <= 0) router.replace('/portal?expired=1');
    };
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, [expiresAt, router]);

  if (remaining === null) return <span className="inline-block h-8 w-20" aria-hidden="true" />;

  const minutes = Math.max(0, Math.ceil(remaining / 60_000));
  const share = Math.min(1, Math.max(0, remaining / SESSION_MS));
  const warn = remaining <= WARN_MS;
  const r = 7;
  const c = 2 * Math.PI * r;

  return (
    <span
      title={labels.title}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium tabular-nums ${warn ? 'bg-warning-bg text-warning-fg' : 'text-ink-muted'}`}
    >
      <svg viewBox="0 0 18 18" className="size-4 -rotate-90" aria-hidden="true">
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
        <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - share)} />
      </svg>
      <span>
        <span className="sr-only">{labels.title}: </span>
        {new Intl.NumberFormat(locale).format(minutes)} <span className="sm:hidden">{labels.short}</span>
        <span className="max-sm:hidden">{labels.left}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {warn ? labels.ending : ''}
      </span>
    </span>
  );
}

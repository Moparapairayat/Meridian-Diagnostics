import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';

/** Staff sign-in screens (login, forgot, reset) on the shared AuthShell. */
export function AuthCard({
  eyebrow = 'Staff workspace',
  title,
  intro,
  children,
  footer,
  footerOnWide = true,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  footerOnWide?: boolean;
}) {
  return (
    <AuthShell
      scene="staff"
      hero={{
        headline: 'One record for every branch, from reception to report.',
        text: 'Register once, label from the patient ID, import results, sign and release. Every step is recorded.',
        cta: { href: '/portal', label: 'Patient portal' },
      }}
    >
      <p className="eyebrow-mark text-xs font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-2 text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-ink">{title}</h1>
      {intro && <p className="mt-1.5 text-[0.95rem] text-ink-muted">{intro}</p>}
      <div className="mt-5">{children}</div>
      {/* footerOnWide=false: hide it on wide screens, where the hero already links to the portal. */}
      {footer !== null && (
        <div className={`mt-5 text-center text-sm text-ink-muted ${footerOnWide ? '' : 'lg:hidden'}`}>
          {footer ?? (
            <Link href="/portal" className="inline-flex min-h-6 items-center gap-1 hover:text-ink">
              Looking for your report? <span className="font-semibold text-ink underline underline-offset-4">Patient portal</span>
            </Link>
          )}
        </div>
      )}
    </AuthShell>
  );
}

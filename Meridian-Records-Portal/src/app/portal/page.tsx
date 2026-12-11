import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, BriefcaseMedical, ClipboardList, ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Alert } from '@/components/ui/primitives';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { chipLinkClass } from '@/components/ui/styles';
import { getPendingChallenge, getPortalSession } from '@/lib/portal/session';
import { DemoPatients } from '@/components/portal/DemoPatients';
import { getDemoPatients } from '@/lib/portal/demo-patients';
import { PortalFlow } from './PortalFlow';

export const metadata: Metadata = { title: 'Patient portal' };


export default async function PortalPage({ searchParams }: PageProps<'/portal'>) {
  if (await getPortalSession()) redirect('/portal/reports');
  const lang = await getLang();
  const bn = lang === 'bn';
  const params = await searchParams;
  const pending = await getPendingChallenge();
  const demoPatients = await getDemoPatients();

  return (
    <AuthShell
      scene="patient"
      bn={bn}
      topRight={
        <div className="flex items-start gap-2">
          {demoPatients.length > 0 && <DemoPatients lang={lang} patients={demoPatients} variant="popover" className="hidden lg:block" />}
          <LanguageToggle lang={lang} />
        </div>
      }
      hero={{
        headline: t(lang, 'portal.headline'),
        text: t(lang, 'portal.lede'),
        cta: { href: '/portal/preparation', label: t(lang, 'portal.prepLink') },
      }}
      footer={
        <nav aria-label={t(lang, 'portal.moreLinks')} className="flex flex-wrap items-center justify-center gap-2">
          <Link href="/privacy" className={chipLinkClass}>
            <ShieldCheck aria-hidden="true" className="text-primary" />
            {t(lang, 'portal.privacyLink')}
          </Link>
          <Link href="/login" className={`group ${chipLinkClass}`}>
            <BriefcaseMedical aria-hidden="true" className="text-primary" />
            {t(lang, 'portal.staffLink')}
            <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </nav>
      }
    >
      <p className="eyebrow-mark text-xs font-semibold tracking-widest text-primary uppercase">{t(lang, 'portal.title')}</p>
      <h1 className="mt-2 text-[1.6rem] leading-tight font-semibold tracking-[-0.02em] text-ink">{t(lang, 'portal.formTitle')}</h1>
      <p className="mt-1.5 text-[0.95rem] text-ink-muted">{t(lang, 'portal.formIntro')}</p>

      <div className="mt-5 space-y-5">
        {params.signedout === '1' && <Alert tone="info">{t(lang, 'portal.signedOut')}</Alert>}
        {params.expired === '1' && <Alert tone="info">{t(lang, 'portal.expired')}</Alert>}
        <PortalFlow
          lang={lang}
          initial={pending ? { step: 'code', destination: pending.destination, attempt: 0 } : { step: 'request', attempt: 0 }}
        />
        {demoPatients.length > 0 && !pending && <DemoPatients lang={lang} patients={demoPatients} variant="inline" className="lg:hidden" />}
      </div>

      <Link
        href="/portal/preparation"
        className="group mt-6 flex min-h-14 items-center gap-3 rounded-lg border border-line bg-canvas px-4 transition-colors hover:border-line-strong lg:hidden"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <ClipboardList aria-hidden="true" className="size-4" />
        </span>
        <span className="flex-1 text-sm font-semibold text-ink">{t(lang, 'portal.prepLink')}</span>
        <ArrowRight aria-hidden="true" className="size-4 text-ink-muted transition-transform group-hover:translate-x-0.5" />
      </Link>
    </AuthShell>
  );
}

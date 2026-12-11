import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { BadgeCheck, Clock, FileWarning, ShieldAlert, ShieldCheck } from 'lucide-react';
import { PortalHeader, PublicFooter } from '@/components/portal/PortalHeader';
import { formatDhakaDateTime } from '@/lib/format';
import { t, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { hashIp } from '@/lib/otp/otp-core';
import { verifyReportCode, type VerifyOutcome } from '@/lib/portal/verify';
import { VERIFY_CODE_RE } from '@/lib/verify-code';

export const metadata: Metadata = { title: 'Report verification', robots: { index: false, follow: false } };

/**
 * Public QR verification (SPEC 13). Admin client, so this page shows ONLY:
 * status, test names, report date, signer and branch, patient initials.
 * Never results or full patient details. Lightly rate-limited by IP hash.
 */
export default async function VerifyPage({ params }: PageProps<'/verify/[code]'>) {
  const lang = await getLang();
  const { code: rawCode } = await params;
  const code = decodeURIComponent(rawCode).trim().toUpperCase();
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  const ipHash = process.env.OTP_SECRET ? hashIp(process.env.OTP_SECRET, ip) : 'none';
  const outcome = await verifyReportCode(code, ipHash);

  return (
    <>
      <PortalHeader lang={lang} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl flex-1 px-5 pt-10 pb-16 sm:px-8">
        <p className="eyebrow-mark text-xs font-semibold tracking-widest text-primary uppercase">{t(lang, 'verify.title')}</p>
        <h1 className="mt-2 font-display text-[2rem] leading-tight font-semibold tracking-[-0.015em] text-ink">
          {t(lang, 'verify.code')}{' '}
          <span className="tabular font-mono text-[1.6rem] tracking-wide text-primary-ink">{VERIFY_CODE_RE.test(code) ? code : '—'}</span>
        </h1>
        <div className="mt-8">
          <Result lang={lang} outcome={outcome} />
        </div>
        <p className="mt-8 flex items-start gap-2 text-sm text-ink-muted">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          {t(lang, 'verify.privacy')}
        </p>
      </main>
      <PublicFooter privacy={t(lang, 'portal.privacyLink')} staff={t(lang, 'portal.staffLink')} />
    </>
  );
}

function Result({ lang, outcome }: { lang: Lang; outcome: VerifyOutcome }) {
  if (outcome.kind === 'rate_limited') {
    return <Banner tone="warn" icon={Clock} title={t(lang, 'verify.rateLimited')} />;
  }
  if (outcome.kind === 'invalid') {
    return <Banner tone="bad" icon={ShieldAlert} title={t(lang, 'verify.invalid')} text={t(lang, 'verify.invalidText')} />;
  }
  const valid = outcome.kind === 'valid';
  return (
    <article className="animate-fade-up overflow-hidden rounded-2xl border border-line bg-surface shadow-md">
      <Banner
        inCard
        tone={valid ? 'good' : 'warn'}
        icon={valid ? BadgeCheck : FileWarning}
        title={t(lang, valid ? 'verify.valid' : 'verify.superseded')}
        text={t(lang, valid ? 'verify.validText' : 'verify.supersededText')}
      />
      <dl className="grid gap-x-6 gap-y-5 px-6 py-6 text-sm sm:grid-cols-2">
        <Item term={t(lang, 'verify.tests')} value={outcome.tests.join(', ')} wide />
        <Item term={t(lang, 'verify.reportDate')} value={formatDhakaDateTime(outcome.signedAt)} />
        <Item term={t(lang, 'verify.version')} value={String(outcome.version)} />
        <Item term={t(lang, 'verify.signedBy')} value={outcome.signer} />
        <Item term={t(lang, 'verify.branch')} value={outcome.branch} />
        <Item term={t(lang, 'verify.patient')} value={outcome.initials} />
      </dl>
      <p className="border-t border-line bg-[#fcfbf9] px-6 py-3 text-xs text-ink-muted">Meridian Diagnostics (Demo) · Central · North · South · East · West</p>
    </article>
  );
}

function Banner({
  tone,
  title,
  text,
  icon: Icon,
  inCard,
}: {
  tone: 'good' | 'warn' | 'bad';
  title: string;
  text?: string;
  icon: typeof BadgeCheck;
  inCard?: boolean;
}) {
  const style = {
    good: 'bg-success-bg text-success border-success-line',
    warn: 'bg-warning-bg text-warning-fg border-warning-border',
    bad: 'bg-danger-bg text-danger border-danger-line',
  }[tone];
  return (
    <div role="status" className={`flex gap-4 p-6 ${style} ${inCard ? 'border-b' : 'animate-fade-up rounded-2xl border shadow-sm'}`}>
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface/70">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div>
        <p className="text-xl font-semibold">{title}</p>
        {text && <p className="mt-1 text-ink-2">{text}</p>}
      </div>
    </div>
  );
}

function Item({ term, value, wide }: { term: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-xs text-ink-muted">{term}</dt>
      <dd className="mt-0.5 text-[0.95rem] font-semibold text-ink">{value}</dd>
    </div>
  );
}

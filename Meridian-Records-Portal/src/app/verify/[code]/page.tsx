import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Check, Clock, EyeOff, RefreshCw, X } from 'lucide-react';
import { PortalHeader, PublicFooter } from '@/components/portal/PortalHeader';
import { VerifyForm } from '@/components/portal/VerifyForm';
import { formatDateTimeLang } from '@/lib/format';
import { t, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { hashIp } from '@/lib/otp/otp-core';
import { verifyReportCode, type VerifyOutcome } from '@/lib/portal/verify';
import { VERIFY_CODE_RE } from '@/lib/verify-code';

export const metadata: Metadata = { title: 'Report verification', robots: { index: false, follow: false } };

type Tone = 'good' | 'warn' | 'bad';

const TONE: Record<Tone, { ring: string; fill: string; text: string; soft: string }> = {
  good: { ring: 'border-success-line', fill: 'bg-success', text: 'text-success', soft: 'bg-success-bg' },
  warn: { ring: 'border-warning-border', fill: 'bg-warning-fg', text: 'text-warning-fg', soft: 'bg-warning-bg' },
  bad: { ring: 'border-danger-line', fill: 'bg-danger', text: 'text-danger', soft: 'bg-danger-bg' },
};

/** "XMCNB4YMFC" -> "XMCNB-4YMFC", easier to compare with the printed code. */
const groupCode = (code: string) => (VERIFY_CODE_RE.test(code) ? `${code.slice(0, 5)}-${code.slice(5)}` : code);

/**
 * Public QR verification (SPEC 13). Admin client, so this page shows ONLY:
 * status, test names, report date, signer and branch, patient initials.
 * Never results or full patient details. Lightly rate-limited by IP hash.
 */
export default async function VerifyPage({ params }: PageProps<'/verify/[code]'>) {
  const lang = await getLang();
  const { code: rawCode } = await params;
  const code = decodeURIComponent(rawCode).replace(/[\s-]/g, '').toUpperCase();
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
  const ipHash = process.env.OTP_SECRET ? hashIp(process.env.OTP_SECRET, ip) : 'none';
  const outcome = await verifyReportCode(code, ipHash);
  const checkedAt = formatDateTimeLang(new Date(), lang);
  const shownCode = VERIFY_CODE_RE.test(code) ? groupCode(code) : code.slice(0, 20) || '—';

  return (
    <>
      <PortalHeader lang={lang} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl flex-1 px-5 pt-10 pb-16 sm:px-8 lg:pt-14">
        <p className="text-sm text-ink-muted">{t(lang, 'verify.title')}</p>

        <Verdict lang={lang} outcome={outcome} />

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div className="flex items-baseline gap-2">
            <dt className="text-ink-muted">{t(lang, 'verify.code')}</dt>
            <dd className="font-mono text-base font-semibold tracking-[0.1em] text-ink">{shownCode}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-ink-muted">{t(lang, 'verify.checkedAt')}</dt>
            <dd className="text-ink">{checkedAt}</dd>
          </div>
        </dl>

        {(outcome.kind === 'valid' || outcome.kind === 'superseded') && <Details lang={lang} outcome={outcome} />}

        {(outcome.kind === 'valid' || outcome.kind === 'superseded') && (
          <section aria-labelledby="proves" className="mt-10 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
            <div>
              <h2 id="proves" className="text-sm font-semibold text-ink">
                {t(lang, 'verify.provesTitle')}
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-2">
                {(['verify.proves1', 'verify.proves2', 'verify.proves3'] as const).map((k) => (
                  <li key={k} className="flex gap-2.5">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                    {t(lang, k)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">{t(lang, 'verify.notShownTitle')}</h2>
              <p className="mt-3 flex gap-2.5 text-sm text-ink-2">
                <EyeOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                {t(lang, 'verify.notShown')}
              </p>
            </div>
          </section>
        )}

        <section aria-labelledby="another" className="mt-10 rounded-2xl bg-sunken/60 p-5 sm:p-6">
          <h2 id="another" className="font-semibold text-ink">
            {t(lang, 'verify.anotherTitle')}
          </h2>
          <div className="mt-4">
            <VerifyForm lang={lang} />
          </div>
        </section>
      </main>
      <PublicFooter privacy={t(lang, 'portal.privacyLink')} staff={t(lang, 'portal.staffLink')} />
    </>
  );
}

function Verdict({ lang, outcome }: { lang: Lang; outcome: VerifyOutcome }) {
  const view =
    outcome.kind === 'valid'
      ? { tone: 'good' as const, icon: Check, title: t(lang, 'verify.valid'), text: t(lang, 'verify.validText') }
      : outcome.kind === 'superseded'
        ? { tone: 'warn' as const, icon: RefreshCw, title: t(lang, 'verify.superseded'), text: t(lang, 'verify.supersededText') }
        : outcome.kind === 'rate_limited'
          ? { tone: 'warn' as const, icon: Clock, title: t(lang, 'verify.rateLimited'), text: '' }
          : { tone: 'bad' as const, icon: X, title: t(lang, 'verify.invalid'), text: `${t(lang, 'verify.invalidText')} ${t(lang, 'verify.invalidHelp')}` };
  const tone = TONE[view.tone];
  const Icon = view.icon;

  return (
    <div role="status" className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
      {/* Seal: a ringed badge, so the verdict reads at a glance from across a desk */}
      <span aria-hidden="true" className={`grid size-20 shrink-0 place-items-center rounded-full border-2 border-dashed ${tone.ring} ${tone.soft}`}>
        <span className={`grid size-13 place-items-center rounded-full ${tone.fill} text-white shadow-sm`}>
          <Icon className="size-7" strokeWidth={2.5} />
        </span>
      </span>
      <div className="min-w-0">
        <h1 className={`font-display text-[2.2rem] leading-[1.1] font-semibold tracking-[-0.015em] sm:text-[2.6rem] ${tone.text}`}>{view.title}</h1>
        {view.text && <p className="mt-2 max-w-xl text-ink-2">{view.text}</p>}
      </div>
    </div>
  );
}

function Details({ lang, outcome }: { lang: Lang; outcome: Extract<VerifyOutcome, { kind: 'valid' | 'superseded' }> }) {
  const rows: [string, React.ReactNode][] = [
    [t(lang, 'verify.signedBy'), <span key="s">{outcome.signer}</span>],
    [t(lang, 'verify.branch'), outcome.branch],
    [t(lang, 'verify.reportDate'), formatDateTimeLang(outcome.signedAt, lang)],
    [t(lang, 'verify.version'), String(outcome.version)],
    [t(lang, 'verify.patient'), <span key="p">{outcome.initials}</span>],
  ];

  return (
    <section aria-labelledby="details" className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <h2 id="details" className="text-sm font-semibold text-ink">
          {t(lang, 'verify.matchTitle')}
        </h2>
      </div>
      <div className="px-5 py-5 sm:px-6">
        <p className="text-xs text-ink-muted">{t(lang, 'verify.tests')}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {outcome.tests.map((name) => (
            <li key={name} className="rounded-md border border-line bg-canvas px-2.5 py-1 text-sm font-medium text-ink">
              {name}
            </li>
          ))}
        </ul>
      </div>
      <dl className="divide-y divide-line border-t border-line">
        {rows.map(([term, value]) => (
          <div key={term} className="grid gap-1 px-5 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4 sm:px-6">
            <dt className="text-sm text-ink-muted">{term}</dt>
            <dd className="text-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

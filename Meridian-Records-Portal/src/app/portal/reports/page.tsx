import type { Metadata } from 'next';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Check, ExternalLink, Inbox } from 'lucide-react';
import { DoctorMode } from '@/components/portal/DoctorMode';
import { DownloadButton } from '@/components/portal/DownloadButton';
import { PortalShell } from '@/components/portal/PortalShell';
import { ReportPaper } from '@/components/portal/ReportPaper';
import { Alert, EmptyState } from '@/components/ui/primitives';
import { buttonClass } from '@/components/ui/styles';
import { appUrl } from '@/lib/app-url';
import { formatDateLang, formatDateTimeLang } from '@/lib/format';
import { t, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { patientReports, requirePatient } from '@/lib/portal/patient';

export const metadata: Metadata = { title: 'Your reports' };

type PortalReport = Awaited<ReturnType<typeof patientReports>>[number];

const downloadLabels = (lang: Lang) => ({
  idle: t(lang, 'portal.download'),
  opening: t(lang, 'portal.opening'),
  opened: t(lang, 'portal.opened'),
  newTab: t(lang, 'portal.opensNewTab'),
});

const testNames = (o: PortalReport) => o.order_items.map((it) => it.test_catalog?.name ?? it.test_code);

export default async function PortalReportsPage({ searchParams }: PageProps<'/portal/reports'>) {
  const patient = await requirePatient();
  const lang = await getLang();
  const params = await searchParams;
  const reports = await patientReports(patient.id);
  const [latest, ...earlier] = reports;
  const today = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  const title = !latest ? t(lang, 'portal.reportsTitle') : !latest.downloaded_at ? t(lang, 'portal.readyTitle') : t(lang, 'portal.latestTitle');

  return (
    <PortalShell lang={lang} active="reports" patient={patient}>
      <header>
        <p className="text-sm text-ink-muted">{today}</p>
        <h1 className="mt-1 font-display text-[2rem] leading-[1.1] font-semibold tracking-[-0.015em] text-ink sm:text-[2.6rem]">{title}</h1>
      </header>

      {params.error === 'unavailable' && (
        <div className="mt-6">
          <Alert tone="danger">{t(lang, 'portal.unavailable')}</Alert>
        </div>
      )}

      {!latest ? (
        <div className="mt-8">
          <EmptyState icon={Inbox} title={t(lang, 'portal.noReports')} />
        </div>
      ) : (
        <>
          <FeaturedReport report={latest} lang={lang} />
          {earlier.length > 0 && <EarlierReports reports={earlier} lang={lang} />}
        </>
      )}

      <section aria-label={t(lang, 'portal.helpTitle')} className="mt-16 grid gap-x-10 gap-y-3 border-t border-line pt-6 text-sm text-ink-muted md:grid-cols-2">
        <p>
          <span className="font-medium text-ink-2">{t(lang, 'portal.genuineTitle')}</span> {t(lang, 'portal.genuine2')} {t(lang, 'portal.genuine3')}
        </p>
        <p>
          <span className="font-medium text-ink-2">{t(lang, 'portal.privacyTitle')}.</span> {t(lang, 'portal.privacyBody')}{' '}
          <Link href="/portal/preparation" className="font-medium text-primary underline-offset-4 hover:underline">
            {t(lang, 'portal.prepLink')}
          </Link>
        </p>
      </section>
    </PortalShell>
  );
}

async function FeaturedReport({ report: o, lang }: { report: PortalReport; lang: Lang }) {
  const current = o.current;
  const tests = testNames(o);
  const verifyUrl = `${appUrl()}/verify/${current.verify_code}`;
  const qrSvg = await QRCode.toString(verifyUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0e2a33', light: '#ffffff00' } });
  const downloadHref = `/portal/reports/${o.id}/download`;
  const amended = current.version > 1;

  const download = (extra: string) => (
    <DownloadButton href={downloadHref} labels={downloadLabels(lang)} srExtra={o.order_no} className={`${buttonClass({ variant: 'primary', size: 'lg' })} ${extra}`} />
  );

  return (
    <section aria-labelledby="latest-tests" className="mt-8 grid gap-8 rounded-2xl border border-line bg-surface p-5 sm:p-8 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
      <div>
        <ReportPaper
          qrSvg={qrSvg}
          verifyCode={current.verify_code}
          tests={tests}
          orderNo={o.order_no}
          signedDate={formatDateLang(current.signed_at, 'en')}
          amended={amended}
          labels={{
            flipToVerify: t(lang, 'portal.flipToVerify'),
            flipToFront: t(lang, 'portal.flipToFront'),
            code: t(lang, 'portal.verifyCode'),
            paper: t(lang, 'portal.paperLabel'),
          }}
        />
      </div>

      <div className="min-w-0">
        <p className="text-sm">
          {o.downloaded_at ? (
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Check aria-hidden="true" className="size-4 text-success" />
              {t(lang, 'portal.downloaded')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 font-semibold text-gold-ink">
              <span aria-hidden="true" className="size-2 rounded-full bg-brand-gold" />
              {t(lang, 'portal.notDownloadedYet')}
            </span>
          )}
        </p>

        <h2 id="latest-tests" className="mt-2 text-xl leading-snug font-semibold text-ink sm:text-2xl">
          {tests.join(', ')}
        </h2>

        <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-sm">
          {o.signerName && (
            <>
              <dt className="text-ink-muted">{t(lang, 'portal.signedBy')}</dt>
              <dd className="font-medium text-ink">{o.signerName}</dd>
            </>
          )}
          <dt className="text-ink-muted">{t(lang, 'portal.signedOn')}</dt>
          <dd className="text-ink">
            <time dateTime={current.signed_at}>{formatDateTimeLang(current.signed_at, lang)}</time>
          </dd>
          <dt className="text-ink-muted">{t(lang, 'portal.order')}</dt>
          <dd className="font-mono text-ink">{o.order_no}</dd>
          {o.branches?.name && (
            <>
              <dt className="text-ink-muted">{t(lang, 'portal.branch')}</dt>
              <dd className="text-ink">{o.branches.name}</dd>
            </>
          )}
          <dt className="text-ink-muted">{t(lang, 'portal.verifyCode')}</dt>
          <dd className="font-mono font-semibold tracking-[0.08em] text-ink">
            {current.verify_code.slice(0, 5)}-{current.verify_code.slice(5)}
          </dd>
        </dl>

        {amended && (
          <p className="mt-5 border-l-[3px] border-warning-border bg-warning-bg px-3 py-2 text-sm text-warning-fg">
            <span className="font-semibold">
              {t(lang, 'portal.amended')} · {t(lang, 'portal.version')} {current.version}.
            </span>{' '}
            {t(lang, 'portal.amendedNote')}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <div className="hidden md:block">{download('')}</div>
          <DoctorMode
            qrSvg={qrSvg}
            verifyCode={current.verify_code}
            buttonClassName={buttonClass({ variant: 'secondary', size: 'lg' })}
            labels={{
              open: t(lang, 'portal.showDoctor'),
              title: t(lang, 'portal.doctorTitle'),
              body: t(lang, 'portal.doctorBody'),
              code: t(lang, 'portal.verifyCode'),
              close: t(lang, 'portal.close'),
              org: 'Meridian Diagnostics (Demo)',
            }}
          />
          <a
            href={`/verify/${current.verify_code}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t(lang, 'portal.checkOnline')}
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">{t(lang, 'portal.opensNewTab')}</span>
          </a>
        </div>
      </div>

      {/* Phones: the main action stays within thumb reach */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-canvas/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {download('w-full')}
      </div>
    </section>
  );
}

function EarlierReports({ reports, lang }: { reports: PortalReport[]; lang: Lang }) {
  const byYear = new Map<string, PortalReport[]>();
  for (const o of reports) {
    const year = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: 'Asia/Dhaka', year: 'numeric' }).format(new Date(o.current.signed_at));
    byYear.set(year, [...(byYear.get(year) ?? []), o]);
  }

  return (
    <section aria-labelledby="earlier-heading" className="mt-14">
      <h2 id="earlier-heading" className="text-lg font-semibold text-ink">
        {t(lang, 'portal.earlierReports')}
      </h2>
      {[...byYear].map(([year, items]) => (
        <div key={year} className="mt-5">
          <h3 className="text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">{year}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {items.map((o) => (
              <li key={o.id} className="grid gap-2 py-4 sm:grid-cols-[9.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                <time dateTime={o.current.signed_at} className="text-sm text-ink-muted">
                  {formatDateLang(o.current.signed_at, lang)}
                </time>
                <div className="min-w-0">
                  <p className="font-medium text-ink">{testNames(o).join(', ')}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    <span className="font-mono">{o.order_no}</span>
                    {o.current.version > 1 && (
                      <span className="text-warning-fg">
                        {' '}
                        · {t(lang, 'portal.amended')} ({t(lang, 'portal.version')} {o.current.version})
                      </span>
                    )}
                    {!o.downloaded_at && <span className="font-semibold text-gold-ink"> · {t(lang, 'portal.notDownloadedYet')}</span>}
                  </p>
                </div>
                <DownloadButton
                  href={`/portal/reports/${o.id}/download`}
                  labels={downloadLabels(lang)}
                  srExtra={o.order_no}
                  className={`${buttonClass({ variant: 'secondary', size: 'sm' })} w-full whitespace-nowrap sm:w-auto`}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

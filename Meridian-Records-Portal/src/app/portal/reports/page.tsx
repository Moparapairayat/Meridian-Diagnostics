import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, Inbox, Info } from 'lucide-react';
import { PortalShell } from '@/components/portal/PortalShell';
import { Alert, EmptyState } from '@/components/ui/primitives';
import { buttonClass } from '@/components/ui/styles';
import { formatDhakaDateTime } from '@/lib/format';
import { t, type Lang } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { patientReports, requirePatient } from '@/lib/portal/patient';

export const metadata: Metadata = { title: 'Your reports' };

type PortalReport = Awaited<ReturnType<typeof patientReports>>[number];

export default async function PortalReportsPage({ searchParams }: PageProps<'/portal/reports'>) {
  const patient = await requirePatient();
  const lang = await getLang();
  const params = await searchParams;
  const reports = await patientReports(patient.id);
  const hasNew = reports.some((o) => !o.downloaded_at);

  return (
    <PortalShell lang={lang} active="reports" patient={patient}>
      <header>
        <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">{t(lang, 'portal.reportsTitle')}</h1>
        <p className="mt-1.5 max-w-2xl text-ink-2">{t(lang, 'portal.reportsLede')}</p>
      </header>

      {params.error === 'unavailable' && (
        <div className="mt-6">
          <Alert tone="danger">{t(lang, 'portal.unavailable')}</Alert>
        </div>
      )}

      {hasNew && (
        <p className="mt-6 flex items-start gap-2 border-l-[3px] border-brand-gold bg-gold-soft px-4 py-2.5 text-sm text-gold-ink">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t(lang, 'portal.newNotice')}
        </p>
      )}

      <section aria-labelledby="reports-heading" className="mt-6">
        <h2 id="reports-heading" className="sr-only">
          {t(lang, 'portal.reportsTitle')}
        </h2>
        {reports.length === 0 ? (
          <EmptyState icon={Inbox} title={t(lang, 'portal.noReports')} />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {/* Column headings (md+); rows below stack on phones */}
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,1fr)_10rem_6.5rem_10.5rem] gap-4 border-b border-line bg-sunken/60 px-5 py-2.5 text-xs font-semibold tracking-wide text-ink-muted uppercase md:grid"
            >
              <span>{t(lang, 'portal.colReport')}</span>
              <span>{t(lang, 'portal.releasedOn')}</span>
              <span>{t(lang, 'portal.colStatus')}</span>
              <span className="sr-only">{t(lang, 'portal.download')}</span>
            </div>
            <ul className="divide-y divide-line">
              {reports.map((o) => (
                <ReportRow key={o.id} report={o} lang={lang} />
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="help-heading" className="mt-10 border-t border-line pt-6">
        <h2 id="help-heading" className="text-sm font-semibold text-ink">
          {t(lang, 'portal.helpTitle')}
        </h2>
        <div className="mt-3 grid gap-x-10 gap-y-4 text-sm text-ink-2 md:grid-cols-2">
          <div>
            <h3 className="font-medium text-ink">{t(lang, 'portal.genuineTitle')}</h3>
            <p className="mt-1">
              {t(lang, 'portal.genuine1')} {t(lang, 'portal.genuine2')} {t(lang, 'portal.genuine3')}
            </p>
          </div>
          <div>
            <h3 className="font-medium text-ink">{t(lang, 'portal.privacyTitle')}</h3>
            <p className="mt-1">
              {t(lang, 'portal.privacyBody')} {t(lang, 'portal.sessionNote')}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm">
          <Link href="/portal/preparation" className="font-medium text-primary underline-offset-4 hover:underline">
            {t(lang, 'portal.prepLink')} →
          </Link>
        </p>
      </section>
    </PortalShell>
  );
}

function ReportRow({ report: o, lang }: { report: PortalReport; lang: Lang }) {
  const current = o.current!;
  const tests = o.order_items.map((it) => it.test_catalog?.name ?? it.test_code);
  const isNew = !o.downloaded_at;

  return (
    <li className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_10rem_6.5rem_10.5rem] md:items-center md:gap-4">
      <div className="min-w-0">
        <p className="font-medium text-ink">{tests.join(', ')}</p>
        <p className="mt-0.5 text-sm text-ink-muted">
          <span className="tabular font-mono">{o.order_no}</span>
          {o.branches?.name && <> · {o.branches.name}</>}
          {' · '}
          {t(lang, 'portal.version')} {current.version}
          {current.version > 1 && <span className="font-semibold text-warning-fg"> · {t(lang, 'portal.amended')}</span>}
        </p>
        {current.version > 1 && <p className="mt-1 text-sm text-warning-fg">{t(lang, 'portal.amendedNote')}</p>}
      </div>

      <p className="text-sm text-ink-2">
        <span className="text-ink-muted md:hidden">{t(lang, 'portal.releasedOn')}: </span>
        <time dateTime={current.signed_at}>{formatDhakaDateTime(current.signed_at)}</time>
      </p>

      <p className="text-sm">
        <span className="sr-only">{t(lang, 'portal.colStatus')}: </span>
        {isNew ? (
          <span className="rounded bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink">{t(lang, 'portal.newBadge')}</span>
        ) : (
          <span className="text-ink-muted">{t(lang, 'portal.downloaded')}</span>
        )}
      </p>

      <a href={`/portal/reports/${o.id}/download`} className={`${buttonClass({ variant: isNew ? 'primary' : 'secondary', size: 'sm' })} w-full md:w-auto whitespace-nowrap`}>
        <Download aria-hidden="true" />
        {t(lang, 'portal.download')}
        <span className="sr-only"> {o.order_no}</span>
      </a>
    </li>
  );
}

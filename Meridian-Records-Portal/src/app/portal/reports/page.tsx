import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardList, Download, FileText, Inbox, QrCode, ShieldCheck } from 'lucide-react';
import { PortalShell } from '@/components/portal/PortalShell';
import { Alert, EmptyState } from '@/components/ui/primitives';
import { buttonClass } from '@/components/ui/styles';
import { formatDhakaDate, formatDhakaDateTime } from '@/lib/format';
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
  const firstName = patient.full_name.split(' ')[0];
  const notDownloaded = reports.filter((o) => !o.downloaded_at).length;
  const latest = reports[0]?.current?.signed_at ?? null;

  return (
    <PortalShell lang={lang} active="reports" patient={patient}>
      {/* Welcome and summary */}
      <section aria-labelledby="welcome" className="animate-fade-up rounded-[20px] border border-line bg-surface p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="tabular rounded-full bg-sunken px-2.5 py-1 font-mono font-medium text-ink-2">{patient.patient_code}</span>
            </div>
            <h1 id="welcome" className="mt-3 font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[2.4rem]">
              {t(lang, 'portal.welcome')} <span className="text-primary">{firstName}</span>
            </h1>
            <p className="mt-1.5 text-ink-2">{t(lang, 'portal.dashLede')}</p>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-[14px] border border-line bg-[#fcfbf9] xl:min-w-[26rem]">
            <Stat label={t(lang, 'portal.statReports')} value={String(reports.length)} />
            <Stat label={t(lang, 'portal.statNew')} value={String(notDownloaded)} highlight={notDownloaded > 0} />
            <Stat label={t(lang, 'portal.statLatest')} value={latest ? formatDhakaDate(latest) : '-'} small />
          </dl>
        </div>
      </section>

      {params.error === 'unavailable' && (
        <div className="mt-6">
          <Alert tone="danger">{t(lang, 'portal.unavailable')}</Alert>
        </div>
      )}

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
        {/* Report list */}
        <section aria-labelledby="reports-heading">
          <h2 id="reports-heading" className="flex items-baseline gap-2 text-lg font-semibold text-ink">
            {t(lang, 'portal.reportsTitle')}
            <span className="tabular text-sm font-medium text-ink-muted">({reports.length})</span>
          </h2>

          {reports.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={Inbox} title={t(lang, 'portal.noReports')} />
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {reports.map((o, i) => (
                <ReportCard key={o.id} report={o} lang={lang} delay={Math.min(i, 6) * 50} />
              ))}
            </ul>
          )}
        </section>

        {/* Help column */}
        <aside aria-label={t(lang, 'portal.moreLinks')} className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 xl:block xl:space-y-4">
          <section className="rounded-[18px] border border-line bg-surface p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <QrCode aria-hidden="true" className="size-5 text-primary" />
              {t(lang, 'portal.genuineTitle')}
            </h2>
            <ol className="mt-4 space-y-3 text-sm text-ink-2">
              {(['portal.genuine1', 'portal.genuine2', 'portal.genuine3'] as const).map((key, n) => (
                <li key={key} className="flex gap-3">
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{n + 1}</span>
                  <span className="pt-0.5">{t(lang, key)}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-[18px] border border-line bg-surface p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <ShieldCheck aria-hidden="true" className="size-5 text-primary" />
              {t(lang, 'portal.privacyTitle')}
            </h2>
            <p className="mt-3 text-sm text-ink-2">{t(lang, 'portal.privacyBody')}</p>
            <p className="mt-2 text-sm text-ink-muted">{t(lang, 'portal.sessionNote')}</p>
          </section>

          <Link
            href="/portal/preparation"
            className="group flex items-center gap-3 rounded-[18px] border border-line bg-gold-soft md:col-span-2 xl:col-span-1 p-5 text-ink shadow-sm transition-colors hover:border-brand-gold"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface text-gold-ink">
              <ClipboardList aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t(lang, 'portal.prepTitle')}</span>
              <span className="mt-0.5 block text-sm text-ink-2">{t(lang, 'portal.prepLede')}</span>
            </span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </aside>
      </div>
    </PortalShell>
  );
}

function Stat({ label, value, highlight = false, small = false }: { label: string; value: string; highlight?: boolean; small?: boolean }) {
  return (
    <div className="min-w-0 px-3 py-3 sm:px-4">
      <dt className="text-xs leading-snug text-ink-muted">{label}</dt>
      <dd className={`tabular mt-1 font-semibold ${small ? 'text-sm sm:text-base' : 'text-2xl'} ${highlight ? 'text-gold-ink' : 'text-ink'}`}>{value}</dd>
    </div>
  );
}

function ReportCard({ report: o, lang, delay }: { report: PortalReport; lang: Lang; delay: number }) {
  const current = o.current!;
  const tests = o.order_items.map((it) => it.test_catalog?.name ?? it.test_code);
  const isNew = !o.downloaded_at;

  return (
    <li className="animate-fade-up overflow-hidden rounded-[18px] border border-line bg-surface shadow-sm" style={{ animationDelay: `${delay}ms` }}>
      <div className="p-5">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-primary-soft text-primary">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="tabular font-mono text-sm font-medium text-ink-2">{o.order_no}</p>
              {isNew ? (
                <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-semibold text-gold-ink">{t(lang, 'portal.newBadge')}</span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  {t(lang, 'portal.downloaded')}
                </span>
              )}
            </div>

            <h3 className="sr-only">
              {t(lang, 'portal.tests')}: {tests.join(', ')}
            </h3>
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-hidden="true">
              {tests.map((name) => (
                <li key={name} className="rounded-[8px] border border-line bg-[#fcfbf9] px-2.5 py-1 text-sm font-medium text-ink">
                  {name}
                </li>
              ))}
            </ul>

            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-ink-muted">{t(lang, 'portal.releasedOn')}</dt>
                <dd className="text-ink">
                  <time dateTime={current.signed_at}>{formatDhakaDateTime(current.signed_at)}</time>
                </dd>
              </div>
              {o.branches?.name && (
                <div className="flex gap-1.5">
                  <dt className="text-ink-muted">{t(lang, 'portal.branch')}</dt>
                  <dd className="text-ink">{o.branches.name}</dd>
                </div>
              )}
              <div className="flex gap-1.5">
                <dt className="text-ink-muted">{t(lang, 'portal.version')}</dt>
                <dd className="tabular text-ink">{current.version}</dd>
              </div>
            </dl>

            {current.version > 1 && (
              <p className="mt-3 rounded-[10px] border border-warning-border bg-warning-bg px-3 py-2 text-sm text-warning-fg">
                <span className="font-semibold">{t(lang, 'portal.amended')}:</span> {t(lang, 'portal.amendedNote')}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line bg-[#fcfbf9] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <QrCode aria-hidden="true" className="size-4 shrink-0" />
          {t(lang, 'portal.pdfMeta')}
        </p>
        <a href={`/portal/reports/${o.id}/download`} className={`${buttonClass({ variant: 'primary', size: 'md' })} w-full sm:w-auto`}>
          <Download aria-hidden="true" />
          {t(lang, 'portal.download')}
          <span className="sr-only"> {o.order_no}</span>
        </a>
      </div>
    </li>
  );
}

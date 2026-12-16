import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PortalHeader, PublicFooter } from '@/components/portal/PortalHeader';
import { VerifyForm } from '@/components/portal/VerifyForm';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

export const metadata: Metadata = { title: 'Report verification', robots: { index: false, follow: false } };

/** Entry page for typing a code by hand; a submitted code goes to /verify/<code>. */
export default async function VerifyEntryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { code } = await searchParams;
  if (typeof code === 'string' && code.trim()) {
    const clean = code
      .replace(/[^a-z0-9]/gi, '')
      .toUpperCase()
      .slice(0, 20);
    if (clean) redirect(`/verify/${clean}`);
  }
  const lang = await getLang();

  return (
    <>
      <PortalHeader lang={lang} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-xl flex-1 px-5 pt-12 pb-16 sm:px-8">
        <p className="text-sm text-ink-muted">Meridian Diagnostics (Demo)</p>
        <h1 className="mt-1 font-display text-[2.1rem] leading-tight font-semibold tracking-[-0.015em] text-ink">{t(lang, 'verify.title')}</h1>
        <p className="mt-2 text-ink-2">{t(lang, 'verify.intro')}</p>
        <div className="mt-8">
          <VerifyForm lang={lang} />
        </div>
        <p className="mt-8 text-sm text-ink-muted">{t(lang, 'verify.privacy')}</p>
      </main>
      <PublicFooter privacy={t(lang, 'portal.privacyLink')} staff={t(lang, 'portal.staffLink')} />
    </>
  );
}

import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import { PortalHeader, PublicFooter } from '@/components/portal/PortalHeader';
import { t } from '@/lib/i18n';
import { PRIVACY } from '@/lib/i18n/privacy';
import { getLang } from '@/lib/i18n/server';

export const metadata: Metadata = { title: 'Privacy notice' };

export default async function PrivacyPage() {
  const lang = await getLang();
  const content = PRIVACY[lang];

  return (
    <>
      <PortalHeader lang={lang} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 px-5 pt-10 pb-16 sm:px-8">
        <header className="animate-fade-up">
          <p className="tabular eyebrow-mark text-xs font-semibold tracking-widest text-primary uppercase">{content.updated}</p>
          <h1 className="mt-2 font-display text-[2.3rem] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[2.7rem]">{content.title}</h1>
        </header>
        <p className="mt-6 flex items-start gap-3 rounded-lg border border-[#c3d7ea] bg-info-bg px-4 py-3.5 text-[0.95rem] text-info">
          <Info aria-hidden="true" className="mt-0.5 size-[1.1rem] shrink-0" />
          {content.demoNotice}
        </p>

        {/* Table of contents */}
        <nav aria-label={content.title} className="mt-8 rounded-xl border border-line bg-surface p-5 shadow-xs">
          <ol className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {content.sections.map((section, index) => (
              <li key={section.heading}>
                <a href={`#privacy-${index}`} className="inline-flex min-h-6 items-baseline gap-2 text-ink-2 hover:text-primary">
                  <span className="tabular font-mono text-xs text-ink-muted">{String(index + 1).padStart(2, '0')}</span>
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {content.sections.map((section, index) => (
            <section key={section.heading} aria-labelledby={`privacy-${index}`} className="scroll-mt-24">
              <h2 id={`privacy-${index}`} className="flex items-baseline gap-3 font-display text-[1.4rem] font-semibold text-ink">
                <span className="tabular font-mono text-sm text-primary">{String(index + 1).padStart(2, '0')}</span>
                {section.heading}
              </h2>
              {section.paragraphs?.map((p) => (
                <p key={p} className="mt-3 max-w-prose text-[1.02rem] text-ink-2">
                  {p}
                </p>
              ))}
              {section.items && (
                <ul className="mt-4 max-w-prose space-y-2.5 text-[1.02rem] text-ink-2">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>
      <PublicFooter privacy={t(lang, 'portal.privacyLink')} staff={t(lang, 'portal.staffLink')} preparation={t(lang, 'portal.prepTitle')} />
    </>
  );
}

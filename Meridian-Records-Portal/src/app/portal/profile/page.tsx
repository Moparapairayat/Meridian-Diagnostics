import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Bell, Building2, Info, UserRound } from 'lucide-react';
import { PortalShell } from '@/components/portal/PortalShell';
import { logAdminEvent } from '@/lib/audit-admin';
import { formatDhakaDate, formatDhakaDateTime, maskEmail, maskPhone } from '@/lib/format';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { patientProfile, requirePatient } from '@/lib/portal/patient';
import { createAdminClient } from '@/lib/supabase/admin';

export const metadata: Metadata = { title: 'My details' };

const SEX: Record<string, MessageKey> = { female: 'portal.sexFemale', male: 'portal.sexMale', other: 'portal.sexOther' };

/** Read-only view of the signed-in patient's own record. Edits stay with reception (SPEC 4). */
export default async function PortalProfilePage() {
  const patient = await requirePatient();
  const lang = await getLang();
  const profile = await patientProfile(patient.id);
  if (!profile) redirect('/portal?expired=1');

  // Reading personal data is an access like any other: record it (no personal fields in details).
  await logAdminEvent(createAdminClient(), 'patient', 'portal_view_profile', 'patients', patient.id);

  const sex = SEX[profile.sex];
  const sections: { title: MessageKey; icon: typeof UserRound; rows: [MessageKey, string, boolean?][] }[] = [
    {
      title: 'portal.sectionPersonal',
      icon: UserRound,
      rows: [
        ['portal.fullName', profile.full_name],
        ['portal.patientId', profile.patient_code, true],
        ['portal.age', `${profile.age_years} ${t(lang, 'portal.years')}`],
        ['portal.sex', sex ? t(lang, sex) : profile.sex],
      ],
    },
    {
      title: 'portal.sectionContact',
      icon: Bell,
      rows: [
        ['portal.phone', maskPhone(profile.phone), true],
        ['portal.email', profile.email ? maskEmail(profile.email) : t(lang, 'portal.notGiven')],
        ['portal.emailNotices', t(lang, profile.email_opt_in ? 'portal.on' : 'portal.off')],
        ['portal.preferredChannel', t(lang, profile.preferred_channel === 'email' ? 'portal.channelEmail' : 'portal.channelSms')],
        ['portal.language', profile.language === 'bn' ? 'বাংলা' : 'English'],
      ],
    },
    {
      title: 'portal.sectionRegistration',
      icon: Building2,
      rows: [
        ['portal.registeredBranch', profile.branches?.name ?? '-'],
        ['portal.registeredOn', formatDhakaDate(profile.created_at)],
        ['portal.consent', `${t(lang, 'portal.consentGiven')} · ${formatDhakaDateTime(profile.consent_given_at)} · ${profile.consent_version}`],
      ],
    },
  ];

  return (
    <PortalShell lang={lang} active="profile" patient={patient}>
      <header className="animate-fade-up">
        <h1 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[2.4rem]">{t(lang, 'portal.profileTitle')}</h1>
        <p className="mt-1.5 max-w-2xl text-ink-2">{t(lang, 'portal.profileLede')}</p>
      </header>

      <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-5">
          {sections.map((section) => (
            <ProfileSection key={section.title} lang={lang} {...section} />
          ))}
        </div>

        <aside className="space-y-4">
          <section className="rounded-[18px] border border-line bg-surface p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <Info aria-hidden="true" className="size-5 text-primary" />
              {t(lang, 'portal.privacyTitle')}
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-2">
              <li>{t(lang, 'portal.changeDetails')}</li>
              <li>{t(lang, 'portal.maskedNote')}</li>
              <li className="text-ink-muted">{t(lang, 'portal.viewRecorded')}</li>
            </ul>
          </section>
        </aside>
      </div>
    </PortalShell>
  );
}

function ProfileSection({ lang, title, icon: Icon, rows }: { lang: Lang; title: MessageKey; icon: typeof UserRound; rows: [MessageKey, string, boolean?][] }) {
  return (
    <section aria-labelledby={title} className="animate-fade-up rounded-[18px] border border-line bg-surface shadow-sm">
      <h2 id={title} className="flex items-center gap-2.5 border-b border-line px-5 py-4 font-semibold text-ink">
        <span className="grid size-8 place-items-center rounded-[9px] bg-primary-soft text-primary">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        {t(lang, title)}
      </h2>
      <dl className="divide-y divide-line">
        {rows.map(([label, value, mono]) => (
          <div key={label} className="grid gap-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm text-ink-muted">{t(lang, label)}</dt>
            <dd className={`min-w-0 font-medium break-words text-ink ${mono ? 'tabular font-mono text-[0.95rem]' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

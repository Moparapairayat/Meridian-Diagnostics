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
      <header>
        <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.01em] text-ink sm:text-[2.1rem]">{t(lang, 'portal.profileTitle')}</h1>
        <p className="mt-1.5 max-w-2xl text-ink-2">{t(lang, 'portal.profileLede')}</p>
      </header>

      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <ProfileSection key={section.title} lang={lang} {...section} />
        ))}
      </div>

      <section aria-labelledby="profile-notes" className="mt-10 border-t border-line pt-6 text-sm text-ink-2">
        <h2 id="profile-notes" className="flex items-center gap-2 font-semibold text-ink">
          <Info aria-hidden="true" className="size-4 text-primary" />
          {t(lang, 'portal.privacyTitle')}
        </h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-1.5 pl-5">
          <li>{t(lang, 'portal.changeDetails')}</li>
          <li>{t(lang, 'portal.maskedNote')}</li>
          <li>{t(lang, 'portal.viewRecorded')}</li>
        </ul>
      </section>
    </PortalShell>
  );
}

function ProfileSection({ lang, title, icon: Icon, rows }: { lang: Lang; title: MessageKey; icon: typeof UserRound; rows: [MessageKey, string, boolean?][] }) {
  return (
    <section aria-labelledby={title} className="overflow-hidden rounded-xl border border-line bg-surface">
      <h2 id={title} className="flex items-center gap-2 border-b border-line bg-sunken/60 px-5 py-3 text-sm font-semibold text-ink">
        <Icon aria-hidden="true" className="size-4 text-primary" />
        {t(lang, title)}
      </h2>
      <dl className="divide-y divide-line">
        {rows.map(([label, value, mono]) => (
          <div key={label} className="grid gap-1 px-5 py-3 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm text-ink-muted">{t(lang, label)}</dt>
            <dd className={`min-w-0 font-medium break-words text-ink ${mono ? 'tabular font-mono text-[0.95rem]' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

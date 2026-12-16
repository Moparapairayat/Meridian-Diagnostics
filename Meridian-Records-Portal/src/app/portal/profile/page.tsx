import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Bell, Building2, Info, UserRound } from 'lucide-react';
import { PortalShell, avatarLetters } from '@/components/portal/PortalShell';
import { logAdminEvent } from '@/lib/audit-admin';
import { formatDateLang, formatDateTimeLang, formatNumberLang, maskEmail, maskPhone } from '@/lib/format';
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
        ['portal.age', `${formatNumberLang(profile.age_years, lang)} ${t(lang, 'portal.years')}`],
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
        ['portal.registeredOn', formatDateLang(profile.created_at, lang)],
        ['portal.consent', `${t(lang, 'portal.consentGiven')} · ${formatDateTimeLang(profile.consent_given_at, lang)} · ${profile.consent_version}`],
      ],
    },
  ];

  return (
    <PortalShell lang={lang} active="profile" patient={patient}>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-ink font-display text-xl font-semibold text-canvas">
          {avatarLetters(profile.full_name)}
        </span>
        <div className="min-w-0">
          <p className="text-sm text-ink-muted">{t(lang, 'portal.profileTitle')}</p>
          <h1 className="mt-0.5 font-display text-[2rem] leading-[1.1] font-semibold tracking-[-0.015em] break-words text-ink sm:text-[2.4rem]">{profile.full_name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-2">{profile.patient_code}</p>
        </div>
      </header>
      <p className="mt-6 max-w-2xl text-ink-2">{t(lang, 'portal.profileLede')}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {sections.map((section, i) => (
          <div key={section.title} className={i === sections.length - 1 ? 'lg:col-span-2' : ''}>
            <ProfileSection lang={lang} {...section} />
          </div>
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
          <div key={label} className="grid gap-1 px-5 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm text-ink-muted">{t(lang, label)}</dt>
            <dd className={`min-w-0 font-medium break-words text-ink ${mono ? 'tabular font-mono text-[0.95rem]' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

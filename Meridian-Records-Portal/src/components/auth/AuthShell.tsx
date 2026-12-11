import Link from 'next/link';
import type { ReactNode } from 'react';
import { BadgeCheck, ChevronRight, Download, FileText, FlaskConical, QrCode, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

/*
 * Sign-in layout: one centred card with a white form panel on the left and an
 * inset hero on the right with a headline and floating product cards. The hero is
 * decorative (aria-hidden) and uses only illustrative, fictional content.
 */

export interface HeroCopy {
  headline: string;
  text: string;
  cta?: { href: string; label: string };
}

function Float({ className = '', delay = '0s', children }: { className?: string; delay?: string; children: ReactNode }) {
  return (
    <div className={`absolute animate-float ${className}`} style={{ animationDelay: delay }}>
      {children}
    </div>
  );
}

function StaffScene() {
  const rows = [
    { initials: 'RU', name: 'Rahim U.', test: 'FBS · LIPID', status: 'In lab', tone: 'bg-warning-bg text-warning-fg' },
    { initials: 'AB', name: 'Ayesha B.', test: 'CBC', status: 'Resulted', tone: 'bg-[#f7ece4] text-clay' },
    { initials: 'KC', name: 'Karim C.', test: 'TSH', status: 'Released', tone: 'bg-success-bg text-success' },
  ];
  return (
    <>
      <Float className="bottom-[7%] left-[6%]" delay="0s">
        <div className="w-[16.5rem] rounded-2xl bg-surface p-5 shadow-lg ring-1 ring-black/5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Lab worklist</p>
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[0.7rem] font-semibold text-primary-ink">All branches</span>
          </div>
          <ul className="mt-4 space-y-3">
            {rows.map((r) => (
              <li key={r.initials} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-sunken text-xs font-bold text-ink-2">{r.initials}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{r.name}</span>
                  <span className="block font-mono text-[0.7rem] text-ink-muted">{r.test}</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${r.tone}`}>{r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </Float>
      <Float className="top-[9%] right-[7%]" delay="1.2s">
        <div className="grid size-14 place-items-center rounded-2xl bg-surface text-primary shadow-lg ring-1 ring-black/5">
          <FlaskConical className="size-7" />
        </div>
      </Float>
      <Float className="bottom-[30%] right-[5%]" delay="0.6s">
        <div className="w-52 rounded-2xl bg-surface p-4 shadow-lg ring-1 ring-black/5">
          <p className="text-[0.7rem] font-medium text-ink-muted">Report verification</p>
          <p className="mt-1 font-mono text-sm font-semibold tracking-wider text-ink">K7MPQ29XAD</p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-success-bg px-2 py-0.5 text-[0.7rem] font-semibold text-success">
            <BadgeCheck className="size-3.5" /> Valid · signed
          </p>
        </div>
      </Float>
      <Float className="bottom-[8%] right-[5%]" delay="1.8s">
        <div className="flex items-center gap-2 rounded-full bg-surface/95 px-4 py-2 text-xs font-semibold text-ink shadow-lg ring-1 ring-black/5">
          <ShieldCheck className="size-4 text-primary" /> Every access is recorded
        </div>
      </Float>
    </>
  );
}

function PatientScene({ bn }: { bn: boolean }) {
  return (
    <>
      <Float className="bottom-[7%] left-[6%]" delay="0s">
        <div className="w-[16.5rem] rounded-2xl bg-surface p-5 shadow-lg ring-1 ring-black/5">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <FileText className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{bn ? 'ল্যাব রিপোর্ট প্রস্তুত' : 'Your lab report is ready'}</span>
              <span className="block text-xs text-ink-muted">{bn ? 'প্যাথলজিস্টের স্বাক্ষরিত' : 'Signed by the pathologist'}</span>
            </span>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-semibold text-white">
            <Download className="size-4" /> {bn ? 'পিডিএফ ডাউনলোড' : 'Download PDF'}
          </div>
        </div>
      </Float>
      <Float className="top-[9%] right-[7%]" delay="1.2s">
        <div className="grid size-14 place-items-center rounded-2xl bg-surface text-primary shadow-lg ring-1 ring-black/5">
          <QrCode className="size-7" />
        </div>
      </Float>
      <Float className="bottom-[30%] right-[5%]" delay="0.6s">
        <div className="w-56 rounded-2xl bg-surface p-4 shadow-lg ring-1 ring-black/5">
          <p className="text-[0.7rem] font-medium text-ink-muted">{bn ? 'এককালীন কোড' : 'One-time code'}</p>
          <p className="mt-1.5 flex gap-1.5">
            {['4', '7', '0', '1', '9', '3'].map((d, i) => (
              <span key={i} className="grid h-9 w-7 place-items-center rounded-md bg-sunken font-mono text-sm font-semibold text-ink">
                {d}
              </span>
            ))}
          </p>
          <p className="mt-2 text-[0.7rem] text-ink-muted">{bn ? '৫ মিনিট কাজ করবে' : 'Works for 5 minutes'}</p>
        </div>
      </Float>
      <Float className="bottom-[8%] right-[5%]" delay="1.8s">
        <div className="flex items-center gap-2 rounded-full bg-surface/95 px-4 py-2 text-xs font-semibold text-ink shadow-lg ring-1 ring-black/5">
          <ShieldCheck className="size-4 text-primary" /> {bn ? 'হোয়াটসঅ্যাপ নয়, নিরাপদ পোর্টাল' : 'No WhatsApp. A secure portal.'}
        </div>
      </Float>
    </>
  );
}

function Hero({ copy, scene, bn }: { copy: HeroCopy; scene: 'staff' | 'patient'; bn: boolean }) {
  return (
    <aside className="hidden p-2.5 lg:block">
      <div className="relative h-full overflow-hidden rounded-[22px] bg-[#0b3439]">
        {/* layered light */}
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60rem_40rem_at_85%_10%,rgb(13_107_112/0.75),transparent_60%),radial-gradient(40rem_30rem_at_10%_95%,rgb(154_79_35/0.35),transparent_60%),radial-gradient(30rem_24rem_at_55%_55%,rgb(159_211_207/0.18),transparent_70%)]" />
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.18] [background-image:radial-gradient(rgb(255_255_255/0.6)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

        <div className="relative max-w-sm p-10 text-white">
          <h2 className="font-display text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">{copy.headline}</h2>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-[#cfe0e1]">{copy.text}</p>
          {copy.cta && (
            <Link href={copy.cta.href} className="mt-4 inline-flex min-h-10 items-center gap-1 rounded-md font-semibold text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white">
              {copy.cta.label}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>

        <div aria-hidden="true">{scene === 'staff' ? <StaffScene /> : <PatientScene bn={bn} />}</div>
      </div>
    </aside>
  );
}

export function AuthShell({
  hero,
  scene,
  bn = false,
  topRight,
  footer,
  children,
}: {
  hero: HeroCopy;
  scene: 'staff' | 'patient';
  bn?: boolean;
  topRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-[#efebe5] sm:p-5">
      <div className="grid w-full overflow-hidden sm:max-w-[30rem] lg:max-w-[60rem] bg-surface max-sm:min-h-dvh sm:rounded-[28px] sm:shadow-xl sm:ring-1 sm:ring-black/5 lg:min-h-[34rem] lg:grid-cols-[23.5rem_1fr]">
      <main id="main" tabIndex={-1} className="flex min-w-0 flex-col px-5 py-6 sm:px-9 sm:py-7">
        <div className="flex items-center justify-between gap-3">
          <Link href="/portal" className="rounded-lg">
            <Logo subtitle={bn ? 'ডায়াগনস্টিকস' : 'Diagnostics'} />
          </Link>
          {topRight}
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col pt-8 pb-6 sm:justify-center sm:py-5">
          <div className="animate-fade-up">{children}</div>
        </div>
        <div className="mx-auto w-full max-w-sm text-center text-xs leading-relaxed text-ink-muted">
          {footer ?? <>© 2026 Meridian Diagnostics (Demo). Synthetic data only.</>}
        </div>
      </main>
      <Hero copy={hero} scene={scene} bn={bn} />
      </div>
    </div>
  );
}

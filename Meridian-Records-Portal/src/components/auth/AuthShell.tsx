import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { DnaHelix } from './DnaHelix';
import labPhoto from '../../../public/images/auth-lab.jpg';

/*
 * Sign-in layout: one centred card with a white form panel on the left and an
 * inset hero on the right: a lab photo with the headline. The photo and the
 * chip are decorative.
 */

export interface HeroCopy {
  headline: string;
  text: string;
  cta?: { href: string; label: string };
}

function Hero({ copy, scene, bn }: { copy: HeroCopy; scene: 'staff' | 'patient'; bn: boolean }) {
  return (
    <aside className="relative hidden lg:block">
      <div className="absolute inset-0 overflow-hidden bg-[#0f3a4a]">
        <Image src={labPhoto} alt="" fill placeholder="blur" sizes="(min-width: 64rem) 1200px, 1px" className="object-cover object-[60%_50%]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_24_36/0.05)_0%,rgb(6_24_36/0.15)_40%,rgb(6_24_36/0.82)_100%)]" />

        <div className="absolute inset-x-0 bottom-0 p-8 text-white">
          <p aria-hidden="true" className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/25 backdrop-blur-md">
            <ShieldCheck className="size-4 text-brand-gold" />
            {scene === 'staff' ? 'Every access is recorded' : bn ? 'হোয়াটসঅ্যাপ নয়, নিরাপদ পোর্টাল' : 'No WhatsApp. A secure portal.'}
          </p>
          <h2 className="max-w-md font-display text-[1.7rem] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">{copy.headline}</h2>
          <p className="mt-2.5 max-w-md text-[0.92rem] leading-relaxed text-white/85">{copy.text}</p>
          {copy.cta && (
            <Link
              href={copy.cta.href}
              className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-[#10304a] shadow-sm transition-colors hover:bg-brand-gold"
            >
              {copy.cta.label}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>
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
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center bg-[#efebe5] sm:p-5">
      {/* Decorative DNA helices in the empty space either side of the card (wide screens only). */}
      <DnaHelix className="absolute top-1/2 left-[calc((100%_-_60rem)/4_-_35px)] hidden max-h-[86dvh] -translate-y-1/2 overflow-hidden opacity-70 xl:flex" />
      <DnaHelix turnSeconds={7.5} className="absolute top-1/2 right-[calc((100%_-_60rem)/4_-_35px)] hidden max-h-[86dvh] -translate-y-1/2 overflow-hidden opacity-70 xl:flex" />
      {/* Page-level controls (the language switch) sit outside the card, top right. */}
      {topRight && <div className="z-10 flex w-full justify-end bg-surface px-4 pt-4 sm:absolute sm:top-5 sm:right-5 sm:w-auto sm:bg-transparent sm:p-0">{topRight}</div>}
      <div className="grid w-full overflow-hidden bg-surface max-sm:flex-1 sm:max-w-[30rem] sm:rounded-[28px] sm:shadow-xl sm:ring-1 sm:ring-black/5 lg:min-h-[34rem] lg:max-w-[60rem] lg:grid-cols-[23.5rem_1fr]">
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-col px-5 py-6 sm:px-9 sm:py-7">
          <Link href="/portal" className="self-start rounded-lg">
            <Logo className="h-20 w-auto sm:h-22" priority />
          </Link>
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

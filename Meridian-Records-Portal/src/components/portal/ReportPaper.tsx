'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { LogoMark } from '@/components/ui/Logo';

/**
 * A small paper-like preview of the report. Turning it over shows the
 * verification side (QR + code). Amended reports show a second sheet behind.
 * The flip is skipped for people who prefer reduced motion.
 */
export function ReportPaper({
  qrSvg,
  verifyCode,
  tests,
  orderNo,
  signedDate,
  amended,
  labels,
}: {
  qrSvg: string;
  verifyCode: string;
  tests: string[];
  orderNo: string;
  signedDate: string;
  amended: boolean;
  labels: { flipToVerify: string; flipToFront: string; code: string; paper: string };
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <figure className="mx-auto w-full max-w-[15rem] md:mx-0">
      <div className="relative mx-auto max-w-[11.5rem] [perspective:1200px] md:max-w-none">
        {amended && <div aria-hidden="true" className="absolute inset-0 translate-x-2 -translate-y-2 rotate-2 rounded-[6px] border border-line bg-[#f4f1ec]" />}
        <div
          className={`relative aspect-[3/4] transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none ${flipped ? '[transform:rotateY(180deg)]' : ''}`}
        >
          {/* Front: report */}
          <div
            aria-hidden={flipped}
            className="absolute inset-0 flex flex-col overflow-hidden rounded-[6px] border border-line bg-white p-4 shadow-[0_1px_2px_rgba(14,42,51,0.06),0_12px_28px_-12px_rgba(14,42,51,0.25)] [backface-visibility:hidden]"
          >
            <span className="sr-only">{labels.paper}</span>
            <div className="flex items-center justify-between border-b border-ink/80 pb-2">
              <LogoMark className="h-5 w-auto" />
              <span className="text-[0.5rem] font-bold tracking-[0.14em] text-ink">LAB REPORT</span>
            </div>
            <div className="mt-2 space-y-1" aria-hidden="true">
              <div className="h-1 w-3/4 rounded-full bg-ink/15" />
              <div className="h-1 w-1/2 rounded-full bg-ink/10" />
            </div>
            <ul className="mt-3 space-y-2.5">
              {tests.slice(0, 4).map((name) => (
                <li key={name}>
                  <p className="truncate text-[0.55rem] font-bold text-ink uppercase">{name}</p>
                  <div className="mt-1 space-y-0.5 border-t border-ink/30 pt-1" aria-hidden="true">
                    <div className="h-[3px] w-full rounded-full bg-ink/10" />
                    <div className="h-[3px] w-5/6 rounded-full bg-ink/10" />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="h-px w-16 bg-ink/50" />
                <p className="mt-1 truncate text-[0.5rem] text-ink-muted">{signedDate}</p>
                <p className="truncate font-mono text-[0.5rem] text-ink-muted">{orderNo}</p>
              </div>
              <div className="size-9 shrink-0 [&_svg]:size-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            </div>
          </div>

          {/* Back: verification */}
          <div
            aria-hidden={!flipped}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[6px] border border-line bg-white p-5 text-center shadow-[0_12px_28px_-12px_rgba(14,42,51,0.25)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <div className="w-full max-w-[9rem] [&_svg]:h-auto [&_svg]:w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-ink-muted uppercase">{labels.code}</p>
            <p className="-mt-2 font-mono text-sm font-bold tracking-[0.12em] text-ink">{verifyCode}</p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center">
        <button
          type="button"
          aria-pressed={flipped}
          onClick={() => setFlipped((f) => !f)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium whitespace-nowrap text-primary hover:bg-primary-soft"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {flipped ? labels.flipToFront : labels.flipToVerify}
        </button>
      </figcaption>
    </figure>
  );
}

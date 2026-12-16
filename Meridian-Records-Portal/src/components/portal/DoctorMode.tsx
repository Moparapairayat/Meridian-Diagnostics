'use client';

import { useRef } from 'react';
import { Stethoscope, X } from 'lucide-react';

/**
 * Full-screen QR code and verification code, so a doctor can check the report
 * straight from the patient's phone. Shows no results (data minimisation):
 * the verify page itself only shows test names, date, signer and initials.
 */
export function DoctorMode({
  qrSvg,
  verifyCode,
  buttonClassName,
  labels,
}: {
  qrSvg: string;
  verifyCode: string;
  buttonClassName: string;
  labels: { open: string; title: string; body: string; code: string; close: string; org: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => dialog.current?.showModal()}>
        <Stethoscope aria-hidden="true" />
        {labels.open}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="doctor-mode-title"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-surface p-0 text-ink backdrop:bg-ink/40"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink-muted">{labels.org}</p>
          <h2 id="doctor-mode-title" className="mt-2 font-display text-[1.9rem] leading-tight font-semibold text-ink">
            {labels.title}
          </h2>
          <div
            className="mt-8 w-full max-w-[18rem] rounded-2xl border border-line bg-white p-5 [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-6 text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">{labels.code}</p>
          <p className="mt-1 font-mono text-[1.75rem] font-bold tracking-[0.18em] text-ink">{verifyCode}</p>
          <p className="mt-5 text-sm text-ink-2">{labels.body}</p>
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-sm font-semibold text-ink hover:bg-sunken"
          >
            <X aria-hidden="true" className="size-4" />
            {labels.close}
          </button>
        </div>
      </dialog>
    </>
  );
}

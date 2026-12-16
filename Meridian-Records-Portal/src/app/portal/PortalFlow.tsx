'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { ArrowLeft, ArrowRight, LoaderCircle, Mail, MessageSquareText, RotateCcw, Smartphone } from 'lucide-react';
import { buttonClass, choiceClass, filledInputClass, labelClass } from '@/components/ui/styles';
import { t, type Lang } from '@/lib/i18n';
import type { DemoPatient } from '@/lib/portal/demo-patients';
import { portalAction, type PortalState } from './actions';

function Submit({ label, pending: pendingLabel, intent, variant = 'dark' }: { label: string; pending: string; intent: string; variant?: 'dark' | 'secondary' }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="intent" value={intent} disabled={pending} className={buttonClass({ variant, size: 'lg', full: true, pill: true })}>
      {pending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
      {pending ? pendingLabel : label}
    </button>
  );
}

function Message({ lang, state }: { lang: Lang; state: PortalState }) {
  if (!state.messageKey) return null;
  const isError = state.messageKey !== 'portal.newCodeSent';
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-md border px-4 py-3 text-sm ${isError ? 'border-danger-line bg-danger-bg text-danger' : 'border-[#bfdcd9] bg-primary-soft text-primary-ink'}`}
    >
      {t(lang, state.messageKey)}
    </p>
  );
}

function useSecondsUntil(at?: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [at]);
  // Capped at 60: the server and browser clocks can differ by a moment.
  return at ? Math.min(60, Math.max(0, Math.ceil((at - now) / 1000))) : 0;
}

function Steps({ lang, step }: { lang: Lang; step: 1 | 2 | 3 }) {
  const items = [t(lang, 'portal.stepDetails'), t(lang, 'portal.stepChannel'), t(lang, 'portal.stepCode')];
  return (
    <ol className="mb-5 flex items-center gap-2 text-sm" aria-label={`${t(lang, 'portal.stepOf')} ${step} / 3`}>
      {items.map((label, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        const active = n === step;
        const done = n < step;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={`grid size-7 place-items-center rounded-full text-xs font-bold ${
                active ? 'bg-primary text-white' : done ? 'bg-primary-soft text-primary-ink' : 'bg-sunken text-ink-muted'
              }`}
            >
              {n}
            </span>
            <span className={active ? 'font-semibold whitespace-nowrap text-ink' : 'sr-only'}>{label}</span>
            {n < 3 && <span aria-hidden="true" className="mx-0.5 h-px w-5 bg-line-strong" />}
          </li>
        );
      })}
    </ol>
  );
}

/** Format check only, so the patient can fix typos before choosing a channel. The server re-validates. */
function looksValid(patientCode: string, phone: string): boolean {
  const digits = phone.replace(/\D/g, '').slice(-11);
  return /^MD-\d{4}-\d{5,}$/.test(patientCode.trim().toUpperCase()) && /^01[3-9]\d{8}$/.test(digits);
}

/**
 * Steps 1 and 2 share one form: the details part is hidden (not removed) while
 * the channel is chosen, so all three values are sent together.
 */
function RequestForm({
  lang,
  state,
  formAction,
  demoPatient,
}: {
  lang: Lang;
  state: PortalState;
  formAction: (data: FormData) => void;
  demoPatient: DemoPatient | null;
}) {
  const [part, setPart] = useState<'details' | 'channel'>('details');
  const [localError, setLocalError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const next = () => {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    if (!looksValid(String(data.get('patientCode') ?? ''), String(data.get('phone') ?? ''))) {
      setLocalError(true);
      form.querySelector<HTMLInputElement>('#patientCode')?.focus();
      return;
    }
    setLocalError(false);
    setPart('channel');
  };

  useEffect(() => {
    if (part === 'channel') formRef.current?.querySelector<HTMLInputElement>('input[name="channel"]:checked')?.focus();
  }, [part]);

  return (
    <div>
      <Steps lang={lang} step={part === 'details' ? 1 : 2} />
      <form
        ref={formRef}
        action={formAction}
        onSubmit={(e) => {
          // Enter in the details part moves on instead of sending.
          if (part === 'details') {
            e.preventDefault();
            next();
          }
        }}
        className="space-y-4"
        noValidate
      >
        {part === 'details' && localError ? (
          <p role="alert" className="rounded-md border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
            {t(lang, 'portal.invalidInput')}
          </p>
        ) : (
          part === 'details' && <Message lang={lang} state={state} />
        )}

        <div hidden={part !== 'details'} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="patientCode" className={labelClass}>
              {t(lang, 'portal.patientId')}
            </label>
            <input
              id="patientCode"
              name="patientCode"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="MD-2026-00012"
              defaultValue={demoPatient?.patientCode}
              aria-describedby="patientCode-hint"
              aria-invalid={localError || undefined}
              className={`${filledInputClass} tabular font-mono tracking-wide uppercase`}
            />
            <p id="patientCode-hint" className="text-[0.8rem] text-ink-muted">
              {t(lang, demoPatient ? 'portal.demoFilled' : 'portal.patientIdHint')}
            </p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="phone" className={labelClass}>
              {t(lang, 'portal.phone')}
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01712345678"
              defaultValue={demoPatient?.phone}
              aria-describedby="phone-hint"
              aria-invalid={localError || undefined}
              className={`${filledInputClass} tabular`}
            />
            <p id="phone-hint" className="text-[0.8rem] text-ink-muted">
              {t(lang, 'portal.phoneHint')}
            </p>
          </div>
          <button type="button" onClick={next} className={buttonClass({ variant: 'dark', size: 'lg', full: true, pill: true })}>
            {t(lang, 'portal.continue')}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>

        <div hidden={part !== 'channel'} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className={`${labelClass} mb-1.5`}>{t(lang, 'portal.channel')}</legend>
            <div className="grid gap-2">
              {(['sms_demo', 'email'] as const).map((ch) => {
                const Icon = ch === 'sms_demo' ? Smartphone : Mail;
                return (
                  <label key={ch} className={choiceClass}>
                    <input type="radio" name="channel" value={ch} defaultChecked={ch === 'sms_demo'} className="sr-only" />
                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
                      <Icon aria-hidden="true" className="size-[1.1rem]" />
                    </span>
                    <span className="text-[0.95rem] leading-snug font-medium text-ink">{t(lang, ch === 'sms_demo' ? 'portal.channelSms' : 'portal.channelEmail')}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <Submit intent="request" label={t(lang, 'portal.sendCode')} pending={t(lang, 'portal.sending')} />
          <button
            type="button"
            onClick={() => setPart('details')}
            className="mx-auto flex min-h-9 items-center gap-1.5 text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t(lang, 'portal.back')}
          </button>
        </div>
      </form>
    </div>
  );
}

/** OTP login: details -> delivery channel -> code. All checks happen in the Server Action. */
export function PortalFlow({ lang, initial, demoPatient = null }: { lang: Lang; initial: PortalState; demoPatient?: DemoPatient | null }) {
  const [state, formAction] = useActionState<PortalState, FormData>(portalAction, initial);
  const wait = useSecondsUntil(state.resendAt);

  if (state.step === 'request') {
    return <RequestForm key={state.attempt} lang={lang} state={state} formAction={formAction} demoPatient={demoPatient} />;
  }

  return (
    <div>
      <Steps lang={lang} step={3} />
      <div className="space-y-5">
        <div role="status">
          <p className="font-medium text-ink">{t(lang, 'portal.sentGeneric')}</p>
          {state.destination && (
            <p className="mt-0.5 text-sm text-ink-muted">
              {t(lang, 'portal.sentTo')}: <span className="tabular font-mono text-ink-2">{state.destination}</span>
            </p>
          )}
        </div>

        {state.demoCode && (
          <aside
            aria-label={t(lang, 'portal.demoSmsTitle')}
            className="animate-fade-up rounded-lg border border-warning-border bg-warning-bg p-4 text-warning-fg shadow-xs"
          >
            <p className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] uppercase">
              <MessageSquareText aria-hidden="true" className="size-4" />
              {t(lang, 'portal.demoSmsTitle')}
            </p>
            <p className="tabular mt-2 font-mono text-[2rem] leading-none font-bold tracking-[0.35em] text-ink">{state.demoCode}</p>
            <p className="mt-2 text-xs">{t(lang, 'portal.demoSmsNote')}</p>
            {state.fellBack && <p className="mt-1 text-xs">{t(lang, 'portal.emailFallback')}</p>}
          </aside>
        )}

        <form key={state.attempt} action={formAction} className="space-y-4" noValidate>
          <Message lang={lang} state={state} />
          <div className="space-y-1.5">
            <label htmlFor="code" className={labelClass}>
              {t(lang, 'portal.codeLabel')}
            </label>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              placeholder="••••••"
              aria-describedby="code-hint"
              className={`${filledInputClass} tabular h-16 text-center font-mono text-[1.75rem] font-semibold tracking-[0.5em] placeholder:tracking-[0.5em]`}
            />
            <p id="code-hint" className="text-sm text-ink-muted">
              {t(lang, 'portal.codeHint')}
            </p>
          </div>
          <Submit intent="code" label={t(lang, 'portal.verify')} pending={t(lang, 'portal.verifying')} />
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <form action={formAction}>
            {wait > 0 ? (
              <p className="tabular text-sm text-ink-muted" aria-live="polite">
                {t(lang, 'portal.resendIn')} {wait} {t(lang, 'portal.seconds')}
              </p>
            ) : (
              <button type="submit" name="intent" value="resend" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
                <RotateCcw aria-hidden="true" />
                {t(lang, 'portal.resend')}
              </button>
            )}
          </form>
          <form action={formAction}>
            <button type="submit" name="intent" value="restart" className="min-h-9 text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline">
              {t(lang, 'portal.startOver')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

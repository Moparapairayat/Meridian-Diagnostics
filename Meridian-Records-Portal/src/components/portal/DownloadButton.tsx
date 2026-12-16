'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Download, LoaderCircle } from 'lucide-react';

type State = 'idle' | 'opening' | 'opened';

/**
 * Link to the download route (which re-checks the session and redirects to a
 * 60-second signed URL). Opens in a new tab so the portal stays open, and
 * tells the patient what is happening.
 */
export function DownloadButton({
  href,
  className,
  labels,
  srExtra,
}: {
  href: string;
  className: string;
  labels: { idle: string; opening: string; opened: string; newTab: string };
  srExtra?: string;
}) {
  const [state, setState] = useState<State>('idle');
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const onClick = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    setState('opening');
    timers.current = [window.setTimeout(() => setState('opened'), 1800), window.setTimeout(() => setState('idle'), 6000)];
  };

  const Icon = state === 'opening' ? LoaderCircle : state === 'opened' ? Check : Download;
  const text = state === 'opening' ? labels.opening : state === 'opened' ? labels.opened : labels.idle;

  return (
    <>
      <a href={href} target="_blank" rel="noopener" onClick={onClick} className={className}>
        <Icon aria-hidden="true" className={state === 'opening' ? 'animate-spin motion-reduce:animate-none' : ''} />
        <span>{text}</span>
        <span className="sr-only">
          {srExtra ? ` ${srExtra}` : ''} {labels.newTab}
        </span>
      </a>
      <span className="sr-only" aria-live="polite">
        {state === 'idle' ? '' : text}
      </span>
    </>
  );
}

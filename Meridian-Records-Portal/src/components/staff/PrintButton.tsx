'use client';

import { Printer } from 'lucide-react';
import { buttonClass } from '@/components/ui/styles';

export function PrintButton({ label = 'Print labels' }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass({ size: 'lg' })}>
      <Printer aria-hidden="true" />
      {label}
    </button>
  );
}

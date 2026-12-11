'use client';

import { useActionState, useState } from 'react';
import { Plus } from 'lucide-react';
import { TestPicker, type CatalogTest } from '@/components/staff/TestPicker';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { primaryButtonClass } from '@/components/ui/styles';
import { createOrderForPatient, type NewOrderState } from './actions';

export function NewOrderForm({ patientId, tests }: { patientId: string; tests: CatalogTest[] }) {
  const [state, formAction] = useActionState<NewOrderState, FormData>(createOrderForPatient, { attempt: 0 });
  const [open, setOpen] = useState(false);

  if (!open && !state.error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong bg-surface/60 px-5 py-4">
        <p className="text-sm text-ink-2">Returning patient? Add tests to a new order. Details stay as registered.</p>
        <button type="button" onClick={() => setOpen(true)} className={primaryButtonClass}>
          <Plus aria-hidden="true" />
          New order
        </button>
      </div>
    );
  }

  return (
    <form key={state.attempt} action={formAction} className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-ink">New order</h2>
      <p className="text-sm text-ink-muted">Patient details are already on file. Choose the tests only.</p>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <input type="hidden" name="patientId" value={patientId} />
      <TestPicker tests={tests} defaultSelected={state.tests} />
      <div className="sm:max-w-xs">
        <SubmitButton pendingText="Creating order…">Create order and invoice</SubmitButton>
      </div>
    </form>
  );
}

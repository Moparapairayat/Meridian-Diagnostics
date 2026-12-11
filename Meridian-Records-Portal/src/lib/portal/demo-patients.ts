import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

/*
 * Demo helper for the patient portal (demo mode only): the two seeded portal
 * demo patients, found by their plus-addressed demo email. Only the patient
 * code, phone and language are returned; all data is synthetic. Nothing is logged.
 */

export interface DemoPatient {
  patientCode: string;
  phone: string;
  language: 'bn' | 'en';
}

const TIMEOUT_MS = 1200;

export async function getDemoPatients(): Promise<DemoPatient[]> {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return [];
  const inbox = process.env.DEMO_INBOX;
  const at = inbox?.indexOf('@') ?? -1;
  if (!inbox || at < 1) return [];
  const emails = ['patient1', 'patient2'].map((tag) => `${inbox.slice(0, at)}+${tag}@${inbox.slice(at + 1)}`);

  try {
    const query = createAdminClient().from('patients').select('patient_code, phone, language').in('email', emails).order('patient_code');
    // A slow or paused database must not hold up the portal page.
    const result = await Promise.race([query, new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS))]);
    if (!result || result.error || !result.data) return [];
    return result.data.map((p) => ({ patientCode: p.patient_code, phone: p.phone, language: p.language === 'en' ? 'en' : 'bn' }));
  } catch {
    return [];
  }
}

import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

/*
 * Demo helper for the patient portal (demo mode only): the first seeded portal
 * demo patient, found by their plus-addressed demo email, so the login form can
 * open already filled in. Only the patient code and phone are returned; all data
 * is synthetic. Nothing is logged.
 */

export interface DemoPatient {
  patientCode: string;
  phone: string;
}

const TIMEOUT_MS = 1200;

export async function getDemoPatient(): Promise<DemoPatient | null> {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return null;
  const inbox = process.env.DEMO_INBOX;
  const at = inbox?.indexOf('@') ?? -1;
  if (!inbox || at < 1) return null;
  const email = `${inbox.slice(0, at)}+patient1@${inbox.slice(at + 1)}`;

  try {
    const query = createAdminClient().from('patients').select('patient_code, phone').eq('email', email).limit(1).maybeSingle();
    // A slow or paused database must not hold up the portal page.
    const result = await Promise.race([query, new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS))]);
    if (!result || result.error || !result.data) return null;
    return { patientCode: result.data.patient_code, phone: result.data.phone };
  } catch {
    return null;
  }
}

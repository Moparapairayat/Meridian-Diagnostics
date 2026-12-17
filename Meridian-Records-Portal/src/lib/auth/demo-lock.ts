import { isDemoStaffEmail } from '@/lib/auth/demo-accounts';

export const DEMO_PASSWORD_LOCKED = 'Demo accounts are shared, so their password cannot be changed.';

/** Demo mode: the six shared demo staff accounts keep their password (no change, no reset email). */
export function isPasswordLockedDemoAccount(email: unknown): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true' && typeof email === 'string' && isDemoStaffEmail(email, process.env.DEMO_INBOX);
}

import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { DEMO_ROLE_KEYS, demoStaffEmails, type DemoRoleKey } from './demo-accounts';

/*
 * Demo upkeep (demo mode only). The six demo staff accounts are shared, and a
 * visitor can still call the Supabase Auth API directly with their session
 * (for example updateUser({ password }) or mfa.enroll()). That would lock
 * everyone else out of the demo. This puts each account back: password =
 * SEED_DEMO_PASSWORD and no MFA factors. Called when a demo sign-in fails and
 * by the daily cron. Never logs addresses or passwords.
 */

async function findUserIds(admin: ReturnType<typeof createAdminClient>, emails: string[]): Promise<Map<string, string>> {
  const wanted = new Set(emails.map((e) => e.toLowerCase()));
  const found = new Map<string, string>();
  for (let page = 1; page <= 5 && found.size < wanted.size; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.warn('demo-heal: listUsers failed', error.code ?? error.status);
      break;
    }
    for (const u of data.users) {
      const email = u.email?.toLowerCase();
      if (email && wanted.has(email)) found.set(email, u.id);
    }
    if (data.users.length < 200) break;
  }
  return found;
}

/** Restores the given demo accounts. Returns how many were restored. */
export async function restoreDemoAccounts(keys: readonly DemoRoleKey[] = DEMO_ROLE_KEYS): Promise<number> {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return 0;
  const password = process.env.SEED_DEMO_PASSWORD;
  const emails = demoStaffEmails(process.env.DEMO_INBOX, keys);
  if (!password || emails.length === 0) return 0;

  const admin = createAdminClient();
  const ids = await findUserIds(admin, emails);
  let restored = 0;
  for (const userId of ids.values()) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    if (error) {
      console.warn('demo-heal: password reset failed', error.code ?? error.status);
      continue;
    }
    const { data: factors, error: listError } = await admin.auth.admin.mfa.listFactors({ userId });
    if (listError) console.warn('demo-heal: listFactors failed', listError.code ?? listError.status);
    for (const factor of factors?.factors ?? []) {
      const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId });
      if (deleteError) console.warn('demo-heal: deleteFactor failed', deleteError.code ?? deleteError.status);
    }
    restored++;
  }
  return restored;
}

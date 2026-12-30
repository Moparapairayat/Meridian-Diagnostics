'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { DEMO_ROLE_KEYS, demoStaffEmail } from '@/lib/auth/demo-accounts';
import { restoreDemoAccounts } from '@/lib/auth/demo-heal';
import { markActive } from '@/lib/auth/staff';
import { safeNextPath } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation/auth';

export interface LoginState {
  error?: string;
  email?: string;
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? undefined,
  });
  const typedEmail = typeof formData.get('email') === 'string' ? String(formData.get('email')).slice(0, 254) : '';

  if (!parsed.success) {
    return { error: 'Enter your work email address and password.', email: typedEmail };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Log the category only, never the email or password.
    console.warn('login failed', error.code ?? error.status);
    return { error: 'The email or password is not correct.', email: typedEmail };
  }

  await markActive();
  redirect(safeNextPath(parsed.data.next));
}

export interface DemoSignInState {
  error?: string;
}

const demoSignInSchema = z.object({
  role: z.enum(DEMO_ROLE_KEYS),
  next: z.string().max(200).optional(),
});

/**
 * Demo mode only: signs in as one of the six seeded demo staff accounts. The
 * browser posts only a role key; the address and the shared demo password are
 * read from the server environment and never reach the page.
 */
export async function demoSignIn(_prev: DemoSignInState, formData: FormData): Promise<DemoSignInState> {
  const unavailable = { error: 'Demo sign-in is not available right now. Use your email and password instead.' };
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return unavailable;

  const parsed = demoSignInSchema.safeParse({ role: formData.get('role'), next: formData.get('next') ?? undefined });
  if (!parsed.success) return unavailable;

  const email = demoStaffEmail(process.env.DEMO_INBOX, parsed.data.role);
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!email || !password) return unavailable;

  const supabase = await createClient();
  let { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'invalid_credentials') {
    // Someone changed the shared password through the Auth API: put it back, then try once more.
    console.warn('demo sign-in: restoring demo account');
    if ((await restoreDemoAccounts([parsed.data.role])) > 0) {
      ({ error } = await supabase.auth.signInWithPassword({ email, password }));
    }
  }
  if (error) {
    console.warn('demo sign-in failed', error.code ?? error.status);
    return unavailable;
  }

  await markActive();
  redirect(safeNextPath(parsed.data.next));
}

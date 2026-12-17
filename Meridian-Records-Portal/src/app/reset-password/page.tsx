import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/AuthCard';
import { Alert } from '@/components/ui/primitives';
import { DEMO_PASSWORD_LOCKED, isPasswordLockedDemoAccount } from '@/lib/auth/demo-lock';
import { hasPasswordResetGrant } from '@/lib/auth/reset-gate';
import { createClient } from '@/lib/supabase/server';
import { ResetPasswordForm } from './ResetPasswordForm';

export const metadata: Metadata = { title: 'Choose a new password' };

export default async function ResetPasswordPage() {
  // Reached only from the emailed link via /auth/confirm, which starts a
  // session and sets the short-lived reset cookie for this user.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId || !(await hasPasswordResetGrant(userId))) redirect('/login?error=link');

  if (isPasswordLockedDemoAccount(data?.claims?.email)) {
    return (
      <AuthCard eyebrow="Account help" title="Password locked" intro="This is a shared demo account.">
        <div className="space-y-4">
          <Alert tone="info">{DEMO_PASSWORD_LOCKED}</Alert>
          <Link href="/staff" className="text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
            Go to the staff area
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard eyebrow="Account help" title="Choose a new password" intro="Pick something you have not used here before.">
      <ResetPasswordForm />
    </AuthCard>
  );
}

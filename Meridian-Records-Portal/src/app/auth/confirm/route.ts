// Verifies email links (password reset, invite) and starts a session.
// Follows the Supabase SSR guide: token_hash + type -> verifyOtp. The `code`
// branch handles the default Supabase template (PKCE) until custom templates
// are enabled with custom SMTP in Phase 7.
import { type EmailOtpType } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { type NextRequest } from 'next/server';
import { grantPasswordReset } from '@/lib/auth/reset-gate';
import { markActive } from '@/lib/auth/staff';
import { safeNextPath } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_TYPES: readonly EmailOtpType[] = ['recovery', 'invite', 'email'];
/** Link types that lead to choosing a (new) password. */
const PASSWORD_TYPES: readonly string[] = ['recovery', 'invite'];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const code = searchParams.get('code');
  let next = safeNextPath(searchParams.get('next'), '/staff', ['/staff', '/reset-password']);

  const supabase = await createClient();
  let ok = false;
  let passwordLink = false;
  let userId: string | undefined;

  if (tokenHash && type && (ALLOWED_TYPES as readonly string[]).includes(type)) {
    const { data, error } = await supabase.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash });
    ok = !error;
    userId = data?.user?.id;
    passwordLink = PASSWORD_TYPES.includes(type);
    if (error) console.warn('auth/confirm: verifyOtp failed', error.code ?? error.status);
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    userId = data?.user?.id;
    // The PKCE link carries no type; forgot-password sends it with next=/reset-password.
    passwordLink = next === '/reset-password';
    if (error) console.warn('auth/confirm: code exchange failed', error.code ?? error.status);
  }

  if (!ok) redirect('/login?error=link');

  if (passwordLink) {
    if (!userId) redirect('/login?error=link');
    await grantPasswordReset(userId);
    next = '/reset-password';
  }

  await markActive();
  redirect(next);
}

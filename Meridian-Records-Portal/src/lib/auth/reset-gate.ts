import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

/*
 * Password changes are only allowed right after a real emailed link
 * (recovery or invite) was verified in /auth/confirm. That route sets this
 * signed, httpOnly cookie for 10 minutes, scoped to /reset-password; the page
 * and the updatePassword action require it, and it is deleted on success.
 * A signed-in session alone is therefore not enough to change a password here.
 *
 * Signed with PORTAL_SESSION_SECRET under its own audience, so a token can
 * never be confused with a portal session token.
 */
const COOKIE = 'pw_reset_ok';
const AUDIENCE = 'meridian-password-reset';
const SECONDS = 10 * 60;
const PATH = '/reset-password';

function key(): Uint8Array {
  const secret = process.env.PORTAL_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('PORTAL_SESSION_SECRET is not configured.');
  return new TextEncoder().encode(secret);
}

export async function grantPasswordReset(userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SECONDS}s`)
    .sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: PATH, maxAge: SECONDS });
}

/** True when the cookie is valid and was issued for this signed-in user. */
export async function hasPasswordResetGrant(userId: string): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUDIENCE, algorithms: ['HS256'] });
    return payload.sub === userId;
  } catch {
    return false;
  }
}

export async function clearPasswordResetGrant(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: PATH });
}

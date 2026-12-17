// Demo-mode email allowlist (pure, unit-tested). In demo mode the public site
// must not become a way to send email to strangers, so only the student's own
// inbox (and its plus-addresses) and explicitly listed addresses are allowed.

function splitAddress(address: string): { local: string; domain: string } | null {
  const value = address.trim().toLowerCase();
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length - 1) return null;
  return { local: value.slice(0, at), domain: value.slice(at + 1) };
}

/** Parses a comma-separated EMAIL_ALLOWLIST value into lower-case addresses. */
export function parseAllowlist(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => splitAddress(s) !== null);
}

/**
 * True when `to` is the demo inbox itself, a plus-address of it
 * (student+anything@gmail.com), or listed in the allowlist.
 */
export function isAllowedDemoRecipient(to: string, demoInbox: string | undefined, allowlist: readonly string[]): boolean {
  const target = splitAddress(to);
  if (!target) return false;
  const full = `${target.local}@${target.domain}`;
  if (allowlist.includes(full)) return true;

  const inbox = demoInbox ? splitAddress(demoInbox) : null;
  if (!inbox || inbox.domain !== target.domain) return false;
  return target.local === inbox.local || target.local.startsWith(`${inbox.local}+`);
}

// Demo staff accounts (SPEC 15), pure helpers with no server-only import so
// they can be unit-tested. The addresses are built on the server from
// DEMO_INBOX and are never sent to the browser.

/** Role keys the login page may post. Each maps to a seeded plus-address tag. */
export const DEMO_ROLES = [
  { key: 'reception_central', tag: 'reception.central', label: 'Receptionist', branch: 'Central' },
  { key: 'reception_north', tag: 'reception.north', label: 'Receptionist', branch: 'North' },
  { key: 'collector', tag: 'collector', label: 'Sample collector', branch: 'Central' },
  { key: 'lab', tag: 'lab', label: 'Lab technician', branch: 'Central' },
  { key: 'patho', tag: 'patho', label: 'Pathologist', branch: 'Central' },
  { key: 'manager', tag: 'manager', label: 'Manager', branch: 'Central' },
] as const;

export type DemoRoleKey = (typeof DEMO_ROLES)[number]['key'];

export const DEMO_ROLE_KEYS = DEMO_ROLES.map((r) => r.key) as [DemoRoleKey, ...DemoRoleKey[]];

const DEMO_TAGS: readonly string[] = DEMO_ROLES.map((r) => r.tag);

function splitAddress(address: string): { local: string; domain: string } | null {
  const at = address.lastIndexOf('@');
  if (at < 1 || at === address.length - 1) return null;
  return { local: address.slice(0, at).toLowerCase(), domain: address.slice(at + 1).toLowerCase() };
}

/** student@gmail.com + "lab" -> student+lab@gmail.com, or null if the inbox is not an address. */
export function demoStaffEmail(inbox: string | undefined, key: DemoRoleKey): string | null {
  const parts = inbox ? splitAddress(inbox.trim()) : null;
  const role = DEMO_ROLES.find((r) => r.key === key);
  if (!parts || !role) return null;
  return `${parts.local}+${role.tag}@${parts.domain}`;
}

/** True when the address is one of the six seeded demo staff accounts. */
export function isDemoStaffEmail(email: string | undefined | null, inbox: string | undefined): boolean {
  if (!email || !inbox) return false;
  const mine = splitAddress(email.trim());
  const base = splitAddress(inbox.trim());
  if (!mine || !base || mine.domain !== base.domain) return false;
  const prefix = `${base.local}+`;
  if (!mine.local.startsWith(prefix)) return false;
  return DEMO_TAGS.includes(mine.local.slice(prefix.length));
}

/** Addresses of the given demo roles (unknown inbox -> empty list). */
export function demoStaffEmails(inbox: string | undefined, keys: readonly DemoRoleKey[] = DEMO_ROLE_KEYS): string[] {
  return keys.map((k) => demoStaffEmail(inbox, k)).filter((e): e is string => e !== null);
}

import { describe, expect, it } from 'vitest';
import { DEMO_ROLE_KEYS, demoStaffEmail, demoStaffEmails, isDemoStaffEmail } from '@/lib/auth/demo-accounts';
import { isAllowedDemoRecipient, parseAllowlist } from '@/lib/email/allowlist';

const INBOX = 'student@example.com';

describe('demo staff accounts', () => {
  it('builds the seeded plus-address for each role key', () => {
    expect(demoStaffEmail(INBOX, 'manager')).toBe('student+manager@example.com');
    expect(demoStaffEmail(INBOX, 'reception_central')).toBe('student+reception.central@example.com');
    expect(DEMO_ROLE_KEYS).toHaveLength(6);
  });

  it('returns null without a usable inbox', () => {
    expect(demoStaffEmail(undefined, 'lab')).toBeNull();
    expect(demoStaffEmail('not-an-address', 'lab')).toBeNull();
  });

  it('recognises only the six demo accounts', () => {
    expect(isDemoStaffEmail('student+patho@example.com', INBOX)).toBe(true);
    expect(isDemoStaffEmail('Student+Manager@Example.com', INBOX)).toBe(true);
    expect(isDemoStaffEmail('student+patient1@example.com', INBOX)).toBe(false);
    expect(isDemoStaffEmail('student@example.com', INBOX)).toBe(false);
    expect(isDemoStaffEmail('student+lab@other.com', INBOX)).toBe(false);
    expect(isDemoStaffEmail('someone+lab@example.com', INBOX)).toBe(false);
    expect(isDemoStaffEmail('student+lab@example.com', undefined)).toBe(false);
  });

  it('lists the accounts the self-heal may restore, and only those', () => {
    expect(demoStaffEmails(INBOX)).toHaveLength(6);
    expect(demoStaffEmails(INBOX, ['manager'])).toEqual(['student+manager@example.com']);
    expect(demoStaffEmails(undefined)).toEqual([]);
    for (const email of demoStaffEmails(INBOX)) expect(isDemoStaffEmail(email, INBOX)).toBe(true);
  });
});

describe('demo email allowlist', () => {
  it('parses a comma-separated list and drops junk', () => {
    expect(parseAllowlist(' A@x.com, ,bad, b@y.org ')).toEqual(['a@x.com', 'b@y.org']);
    expect(parseAllowlist(undefined)).toEqual([]);
  });

  it('allows the demo inbox and its plus-addresses', () => {
    expect(isAllowedDemoRecipient('student@example.com', INBOX, [])).toBe(true);
    expect(isAllowedDemoRecipient('student+patient1@example.com', INBOX, [])).toBe(true);
    expect(isAllowedDemoRecipient('STUDENT+lab@EXAMPLE.com', INBOX, [])).toBe(true);
  });

  it('allows listed addresses only', () => {
    const list = parseAllowlist('tutor@college.example');
    expect(isAllowedDemoRecipient('tutor@college.example', INBOX, list)).toBe(true);
    expect(isAllowedDemoRecipient('stranger@gmail.com', INBOX, list)).toBe(false);
  });

  it('blocks look-alikes', () => {
    expect(isAllowedDemoRecipient('studentx@example.com', INBOX, [])).toBe(false);
    expect(isAllowedDemoRecipient('student@example.com.evil.com', INBOX, [])).toBe(false);
    expect(isAllowedDemoRecipient('student+a@other.com', INBOX, [])).toBe(false);
    expect(isAllowedDemoRecipient('anyone@example.com', undefined, [])).toBe(false);
  });
});

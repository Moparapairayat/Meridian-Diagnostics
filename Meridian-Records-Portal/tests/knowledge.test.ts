import { describe, expect, it } from 'vitest';
import { dhakaToday, isKbCategory, isReviewOverdue, kbSearchFilter, kbSearchTerm, readKbForm, slugify } from '@/lib/knowledge/kb';
import { excerpt, parseInline, parseMarkdown } from '@/lib/knowledge/markdown';

function form(values: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const valid = {
  slug: 'x-ray-preparation',
  category: 'test_preparation',
  titleEn: 'X-ray preparation',
  titleBn: 'এক্স-রের প্রস্তুতি',
  bodyEn: '## Before\n- Remove metal items.',
  bodyBn: '## আগে\n- ধাতব জিনিস খুলে ফেলুন।',
  reviewDate: '2027-06-30',
  published: 'on',
};

describe('knowledge hub search', () => {
  it('keeps English and Bangla words', () => {
    expect(kbSearchTerm('  fasting  ')).toBe('fasting');
    expect(kbSearchTerm('লেবেল')).toBe('লেবেল');
    expect(kbSearchTerm('x-ray')).toBe('x-ray');
  });

  it('strips characters that could break the PostgREST filter', () => {
    expect(kbSearchTerm('a,b),title_en.eq.x')).toBe('a b title en eq x');
    expect(kbSearchTerm('100%*_')).toBe('100');
    expect(kbSearchFilter('fasting')).toBe(
      'title_en.ilike.*fasting*,title_bn.ilike.*fasting*,body_en.ilike.*fasting*,body_bn.ilike.*fasting*',
    );
  });

  it('ignores searches that are too short or not text', () => {
    expect(kbSearchTerm('a')).toBeNull();
    expect(kbSearchTerm('%%')).toBeNull();
    expect(kbSearchTerm(undefined)).toBeNull();
    expect(kbSearchTerm('x'.repeat(200))?.length).toBe(60);
  });
});

describe('knowledge hub rules', () => {
  it('flags a review as overdue only after the review date', () => {
    expect(isReviewOverdue('2026-12-29', '2026-12-30')).toBe(true);
    expect(isReviewOverdue('2026-12-30', '2026-12-30')).toBe(false);
    expect(isReviewOverdue('2027-01-01', '2026-12-30')).toBe(false);
  });

  it('uses the Dhaka date', () => {
    // 20:00 UTC on 31 Dec is already 1 Jan in Dhaka (UTC+6).
    expect(dhakaToday(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
  });

  it('makes web addresses from English titles', () => {
    expect(slugify('Fasting before Blood Sugar & Lipid tests!')).toBe('fasting-before-blood-sugar-lipid-tests');
    expect(slugify('  X-ray: preparation  ')).toBe('x-ray-preparation');
    expect(slugify('শুধু বাংলা')).toBe('');
  });

  it('knows the four categories', () => {
    expect(isKbCategory('sop')).toBe(true);
    expect(isKbCategory('news')).toBe(false);
  });

  it('accepts a complete article form', () => {
    const r = readKbForm(form(valid));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.published).toBe(true);
  });

  it('rejects bad slugs, reserved slugs, missing Bangla and impossible dates', () => {
    expect(readKbForm(form({ ...valid, slug: 'X Ray' })).success).toBe(false);
    expect(readKbForm(form({ ...valid, slug: 'new' })).success).toBe(false);
    expect(readKbForm(form({ ...valid, titleBn: ' ' })).success).toBe(false);
    expect(readKbForm(form({ ...valid, bodyBn: '' })).success).toBe(false);
    expect(readKbForm(form({ ...valid, reviewDate: '2027-02-30' })).success).toBe(false);
    expect(readKbForm(form({ ...valid, category: 'news' })).success).toBe(false);
  });

  it('treats a missing checkbox as unpublished', () => {
    const rest: Record<string, string> = { ...valid };
    delete rest.published;
    const r = readKbForm(form(rest));
    expect(r.success && r.data.published).toBe(false);
  });
});

describe('article markdown', () => {
  it('parses headings, bullets, numbered steps and paragraphs', () => {
    const blocks = parseMarkdown('## Who\n- one\n- **two**\n\nPlain text\nsame paragraph\n1. first\n2. second');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'ul', 'p', 'ol']);
    const ul = blocks[1];
    expect(ul.kind === 'ul' && ul.items[1]).toEqual([{ text: 'two', bold: true }]);
    const p = blocks[2];
    expect(p.kind === 'p' && p.content[0].text).toBe('Plain text same paragraph');
  });

  it('understands Bangla numbered steps', () => {
    const blocks = parseMarkdown('১. প্রথম\n২। দ্বিতীয়');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe('ol');
  });

  it('does not treat a decimal number as a step', () => {
    expect(parseMarkdown('1.5 mg twice a day')[0].kind).toBe('p');
  });

  it('keeps HTML as plain text and leaves unmatched bold markers alone', () => {
    expect(parseInline('<script>alert(1)</script>')).toEqual([{ text: '<script>alert(1)</script>', bold: false }]);
    expect(parseInline('a ** b')).toEqual([{ text: 'a ** b', bold: false }]);
  });

  it('builds a short plain-text excerpt', () => {
    expect(excerpt('## Title\nFirst **important** line.')).toBe('First important line.');
    expect(excerpt('- ' + 'x'.repeat(300), 20)).toHaveLength(20);
  });
});

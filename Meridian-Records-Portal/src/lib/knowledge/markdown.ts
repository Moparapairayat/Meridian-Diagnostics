// A deliberately small Markdown subset for Knowledge Hub articles (pure, unit-tested).
// It returns plain data that a React component renders as elements, so article
// text can never inject HTML: there is no dangerouslySetInnerHTML anywhere.
//
// Supported: "## " and "### " headings, "- " or "* " bullets, numbered steps
// ("1." or Bangla "১।"/"১."), **bold**, and paragraphs separated by blank lines.

export type Inline = { text: string; bold: boolean };

export type Block =
  | { kind: 'heading'; level: 2 | 3; content: Inline[] }
  | { kind: 'ul'; items: Inline[][] }
  | { kind: 'ol'; items: Inline[][] }
  | { kind: 'p'; content: Inline[] };

/** Splits "**bold**" runs. An unmatched "**" is kept as plain text. */
export function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), bold: false });
  return out.filter((part) => part.text.length > 0);
}

const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
// "1. text", "1) text", Bangla digits with "." or the Bangla full stop "।".
const NUMBERED = /^[0-9০-৯]{1,3}[.)।]\s+(.+)$/;

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { kind: 'ul' | 'ol'; items: Inline[][] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: 'p', content: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ kind: 'heading', level: heading[1].length === 2 ? 2 : 3, content: parseInline(heading[2]) });
      continue;
    }
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    if (bullet || numbered) {
      flushParagraph();
      const kind = bullet ? 'ul' : 'ol';
      if (list && list.kind !== kind) flushList();
      if (!list) list = { kind, items: [] };
      list.items.push(parseInline((bullet ?? numbered)![1]));
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** First paragraph or list item as plain text, for list previews. */
export function excerpt(source: string, max = 160): string {
  const first = parseMarkdown(source).find((b) => b.kind !== 'heading');
  let text = '';
  if (first?.kind === 'p') text = first.content.map((i) => i.text).join('');
  else if (first && (first.kind === 'ul' || first.kind === 'ol')) text = first.items[0].map((i) => i.text).join('');
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// PDF report (SPEC 11.2): pdf-lib, A4, English only with the standard
// Helvetica font (it cannot shape Bengali, so all text is sanitised to
// WinAnsi). QR code links to the public verify page. No server-only imports,
// so it can be unit-tested.
//
// Layout follows a conventional printed lab report: letterhead, a ruled
// patient box, plain ruled result tables (abnormal values in bold with H/L),
// and a signature line. Colour is kept to the letterhead.
import { PDFDocument, StandardFonts, degrees, rgb, type Color, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import QRCode from 'qrcode';
import { formatDhakaDateTime } from '@/lib/format';
import { LOGO_MARK_PNG_BASE64, LOGO_PNG_BASE64 } from './logo-data';

export interface ReportResultRow {
  analyte: string;
  value: number;
  unit: string;
  refLow: number;
  refHigh: number;
  flag: string;
}

export interface ReportTest {
  code: string;
  name: string;
  specimen?: string;
  sampleBarcode?: string;
  results: ReportResultRow[];
}

export interface ReportPdfInput {
  branchName: string;
  patientCode: string;
  patientName: string;
  ageYears: number;
  sex: string;
  orderNo: string;
  createdAt: string;
  collectedAt: string | null;
  resultedAt: string | null;
  signedAt: string;
  signerName: string;
  version: number;
  amendReason: string | null;
  verifyCode: string;
  verifyUrl: string;
  tests: ReportTest[];
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 42; // side margin
const RIGHT = PAGE_W - M;
const FOOTER_TOP = 60; // content never goes below this
const SIGN_BLOCK_TOP = 168; // the signature block sits under this on the last page

const INK = rgb(0.1, 0.1, 0.12);
const MUTED = rgb(0.38, 0.4, 0.43);
const RULE = rgb(0.55, 0.58, 0.6);
const BRAND = rgb(0.05, 0.42, 0.44); // logo teal, letterhead only
const AMEND = rgb(0.6, 0.1, 0.08);

const COLS = { analyte: M + 4, result: M + 210, flag: M + 275, unit: M + 315, range: M + 400 };
const ROW_H = 15;

/** Keeps only characters the standard PDF font can encode. */
export function pdfSafe(text: string): string {
  return text
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

/** Shortens text with "..." so it fits into maxWidth. */
function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const safe = pdfSafe(text);
  if (font.widthOfTextAtSize(safe, size) <= maxWidth) return safe;
  let cut = safe;
  while (cut.length > 1 && font.widthOfTextAtSize(`${cut}...`, size) > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}...`;
}

/** Splits text into lines no wider than maxWidth. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of pdfSafe(text).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) line = next;
    else {
      if (line) lines.push(line);
      line = fit(word, font, size, maxWidth);
    }
  }
  if (line) lines.push(line);
  return lines;
}

const dhaka = (value: string | null) => (value ? formatDhakaDateTime(value) : '-');

export async function buildReportPdf(input: ReportPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`Report ${input.orderNo} v${input.version}`));
  doc.setAuthor('Meridian Diagnostics (Demo)');
  doc.setSubject('Synthetic demo data');
  doc.setProducer('Meridian Records Portal');
  doc.setCreationDate(new Date(input.signedAt));

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const logo = await doc.embedPng(Buffer.from(LOGO_PNG_BASE64, 'base64'));
  const logoMark = await doc.embedPng(Buffer.from(LOGO_MARK_PNG_BASE64, 'base64'));

  let page!: PDFPage; // set by addPage() below
  let y = 0;

  const text = (s: string, x: number, size = 9, font: PDFFont = regular, color: Color = INK, atY = y) =>
    page.drawText(pdfSafe(s), { x, y: atY, size, font, color });
  const textRight = (s: string, right: number, size = 9, font: PDFFont = regular, color: Color = INK, atY = y) => {
    const safe = pdfSafe(s);
    page.drawText(safe, { x: right - font.widthOfTextAtSize(safe, size), y: atY, size, font, color });
  };
  const textCentre = (s: string, size: number, font: PDFFont, color: Color = INK, atY = y) => {
    const safe = pdfSafe(s);
    page.drawText(safe, { x: PAGE_W / 2 - font.widthOfTextAtSize(safe, size) / 2, y: atY, size, font, color });
  };
  const rule = (atY: number, thickness = 0.5, color: Color = RULE, x1 = M, x2 = RIGHT) =>
    page.drawLine({ start: { x: x1, y: atY }, end: { x: x2, y: atY }, thickness, color });
  const image = (img: PDFImage, x: number, top: number, height: number) =>
    page.drawImage(img, { x, y: top - height, height, width: (img.width / img.height) * height });

  const addPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    // Watermark first, so the content is drawn on top of it (centred, diagonal).
    const mark = 'DEMO - SYNTHETIC DATA';
    const size = 52;
    const half = bold.widthOfTextAtSize(mark, size) / 2;
    const angle = (35 * Math.PI) / 180;
    page.drawText(mark, {
      x: PAGE_W / 2 - half * Math.cos(angle),
      y: PAGE_H / 2 - half * Math.sin(angle) - 30,
      size,
      font: bold,
      color: rgb(0.75, 0.2, 0.2),
      opacity: 0.08,
      rotate: degrees(35),
    });
  };

  // ---------- Letterhead ----------
  addPage();
  image(logo, M, PAGE_H - 30, 46);
  textRight('Meridian Diagnostics (Demo)', RIGHT, 13, bold, BRAND, PAGE_H - 44);
  textRight(`${input.branchName} branch  -  Department of Laboratory Medicine`, RIGHT, 8.5, regular, MUTED, PAGE_H - 57);
  textRight('Fictional organisation for an academic prototype', RIGHT, 8, regular, MUTED, PAGE_H - 68);
  y = PAGE_H - 88;
  rule(y, 1.4, BRAND);
  rule(y - 2.5, 0.4, BRAND);

  // Title
  y -= 22;
  textCentre('LABORATORY REPORT', 12, bold);
  if (input.version > 1) textRight(`AMENDED - VERSION ${input.version}`, RIGHT, 8, bold, AMEND);

  // ---------- Patient box ----------
  const rows: [string, string, string, string][] = [
    ['Patient name', input.patientName.toUpperCase(), 'Order no.', input.orderNo],
    ['Patient ID', input.patientCode, 'Registered', dhaka(input.createdAt)],
    ['Age / Sex', `${input.ageYears} years / ${input.sex}`, 'Collected', dhaka(input.collectedAt)],
    ['Branch', input.branchName, 'Resulted', dhaka(input.resultedAt)],
    ['Report version', String(input.version), 'Reported', dhaka(input.signedAt)],
  ];
  const boxTop = y - 12;
  const boxH = rows.length * 15 + 10;
  const mid = PAGE_W / 2 + 10;
  page.drawRectangle({ x: M, y: boxTop - boxH, width: RIGHT - M, height: boxH, borderColor: RULE, borderWidth: 0.6 });
  page.drawLine({ start: { x: mid - 8, y: boxTop }, end: { x: mid - 8, y: boxTop - boxH }, thickness: 0.6, color: RULE });
  rows.forEach(([l1, v1, l2, v2], i) => {
    const atY = boxTop - 16 - i * 15;
    for (const [x, label, value, max] of [
      [M + 8, l1, v1, mid - M - 104],
      [mid, l2, v2, RIGHT - mid - 76],
    ] as const) {
      text(label, x, 8.5, regular, MUTED, atY);
      text(':', x + 66, 8.5, regular, MUTED, atY);
      page.drawText(fit(value, bold, 9, max), { x: x + 74, y: atY, size: 9, font: bold, color: INK });
    }
  });
  y = boxTop - boxH - 8;
  textRight('All times are Asia/Dhaka.', RIGHT, 7, italic, MUTED, y);
  y -= 24;

  // Amendment note near the top, so a reader sees it before the results.
  if (input.amendReason) {
    const lines = wrap(input.amendReason, regular, 8.5, RIGHT - M - 12).slice(0, 4);
    text(`Amended report: version ${input.version} replaces the earlier version. Reason:`, M, 8.5, bold, AMEND);
    lines.forEach((line, i) => text(line, M, 8.5, regular, INK, y - 12 - i * 11));
    y -= 12 + lines.length * 11 + 8;
  }

  // ---------- Results ----------
  const continuationHeader = () => {
    addPage();
    image(logoMark, M, PAGE_H - 26, 24);
    text('Meridian Diagnostics (Demo)  -  Laboratory report (continued)', M + 28, 9, bold, INK, PAGE_H - 42);
    textRight(`${input.patientCode}  |  ${input.orderNo}`, RIGHT, 8.5, regular, MUTED, PAGE_H - 42);
    rule(PAGE_H - 56, 0.8, BRAND);
    y = PAGE_H - 80;
  };

  /** Starts a new page when fewer than `needed` points are left. Returns true if it did. */
  const ensureSpace = (needed: number, limit = FOOTER_TOP) => {
    if (y - needed >= limit) return false;
    continuationHeader();
    return true;
  };

  const tableHead = (test: ReportTest, continued: boolean) => {
    text(`${test.name.toUpperCase()}${continued ? ' (CONTINUED)' : ''}`, M, 9.5, bold);
    const meta = [test.specimen && `Specimen: ${test.specimen}`, test.sampleBarcode && `Sample ID: ${test.sampleBarcode}`].filter(Boolean).join('     ');
    if (meta) textRight(meta, RIGHT - 3, 7.5, regular, MUTED);
    y -= 8;
    rule(y, 0.7, INK);
    y -= 11;
    const labels: [keyof typeof COLS, string][] = [
      ['analyte', 'Investigation'],
      ['result', 'Result'],
      ['flag', 'Flag'],
      ['unit', 'Unit'],
      ['range', 'Reference range'],
    ];
    for (const [key, label] of labels) text(label, COLS[key], 8, bold);
    y -= 5;
    rule(y, 0.4);
    y -= 12;
  };

  for (const test of input.tests) {
    ensureSpace(8 + 11 + 17 + ROW_H * Math.min(2, Math.max(1, test.results.length)));
    tableHead(test, false);
    if (test.results.length === 0) {
      text('No result recorded.', COLS.analyte, 9, italic, MUTED);
      y -= ROW_H;
    }
    for (const r of test.results) {
      if (ensureSpace(ROW_H)) tableHead(test, true);
      const abnormal = r.flag === 'H' || r.flag === 'L';
      page.drawText(fit(r.analyte, regular, 9, COLS.result - COLS.analyte - 8), { x: COLS.analyte, y, size: 9, font: regular, color: INK });
      text(String(r.value), COLS.result, 9, abnormal ? bold : regular);
      if (abnormal) text(r.flag, COLS.flag + 6, 9, bold);
      text(r.unit, COLS.unit, 9, regular);
      text(`${r.refLow} - ${r.refHigh}`, COLS.range, 9, regular);
      y -= ROW_H;
    }
    rule(y + ROW_H - 5, 0.7, INK);
    y -= 16;
  }

  // ---------- Notes and end of report ----------
  const notes = [
    'H = above the reference range, L = below the reference range. Abnormal results are printed in bold.',
    'Reference ranges are demo values. Results relate only to the sample received; please discuss them with your doctor.',
  ];
  ensureSpace(notes.length * 10 + 30);
  text('Notes', M, 8, bold, MUTED);
  y -= 11;
  for (const note of notes) {
    text(note, M, 7.5, regular, MUTED);
    y -= 10;
  }
  y -= 14;
  ensureSpace(10, SIGN_BLOCK_TOP);
  textCentre('-- End of report --', 8, italic, MUTED);

  // ---------- Verification (left) and signature (right), bottom of the last page ----------
  const qrSize = 74;
  const qrTop = SIGN_BLOCK_TOP - 18;
  const qrPng = await QRCode.toBuffer(input.verifyUrl, { type: 'png', margin: 0, width: 240, errorCorrectionLevel: 'M' });
  const qr = await doc.embedPng(qrPng);
  page.drawImage(qr, { x: M, y: qrTop - qrSize, width: qrSize, height: qrSize });
  const vx = M + qrSize + 10;
  text('Scan to verify this report', vx, 8, bold, INK, qrTop - 10);
  text('Verification code', vx, 7.5, regular, MUTED, qrTop - 26);
  text(input.verifyCode, vx, 10, bold, INK, qrTop - 39);
  page.drawText(fit(input.verifyUrl, regular, 7, 170), { x: vx, y: qrTop - 54, size: 7, font: regular, color: MUTED });

  const sigRight = RIGHT;
  const sigLeft = RIGHT - 190;
  text('Electronically signed', sigLeft + 4, 8, italic, MUTED, qrTop - 22);
  page.drawLine({ start: { x: sigLeft, y: qrTop - 30 }, end: { x: sigRight, y: qrTop - 30 }, thickness: 0.6, color: INK });
  page.drawText(fit(input.signerName, bold, 10, 190), { x: sigLeft, y: qrTop - 43, size: 10, font: bold, color: INK });
  text('Consultant Pathologist', sigLeft, 8.5, regular, INK, qrTop - 55);
  text(`Signed ${dhaka(input.signedAt)}`, sigLeft, 8, regular, MUTED, qrTop - 67);

  // ---------- Footer on every page ----------
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: 42 }, end: { x: RIGHT, y: 42 }, thickness: 0.4, color: RULE });
    p.drawText('This is a computer-generated report from a demo system with synthetic data. Not for clinical use.', {
      x: M,
      y: 30,
      size: 7,
      font: regular,
      color: MUTED,
    });
    const right = pdfSafe(`${input.orderNo}  -  Page ${i + 1} of ${pages.length}`);
    p.drawText(right, { x: RIGHT - regular.widthOfTextAtSize(right, 7), y: 30, size: 7, font: regular, color: MUTED });
  });

  return doc.save();
}

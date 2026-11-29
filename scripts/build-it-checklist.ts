// Builds docs/IT-CHECKLIST.pdf from docs/IT-CHECKLIST.md (one A4 page) with the Chromium that Playwright ships.
// Run: npx tsx scripts/build-it-checklist.ts   (needs Playwright with Chromium installed on the machine, and pdf-lib from the project)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';

/** Fingerprint of the markdown, stored inside the PDF so a test can tell when the PDF was not rebuilt. */
export const sourceFingerprint = (md: string) => `source-sha256:${createHash('sha256').update(md).digest('hex')}`;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/_{4,}/g, '<span class="blank"></span>');

/** A tiny converter for the subset of Markdown the checklist uses: headings, paragraphs, tables, lists, tick boxes, fenced code. */
export function markdownToHtml(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let i = 0;
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(`<ul>${list.join('')}</ul>`);
    list = [];
  };
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('```')) {
      flush();
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      out.push(`<pre>${esc(code.join('\n'))}</pre>`);
      continue;
    }
    if (line.startsWith('# ')) { flush(); out.push(`<h1>${inline(line.slice(2))}</h1>`); i++; continue; }
    if (line.startsWith('## ')) { flush(); out.push(`<h2>${inline(line.slice(3))}</h2>`); i++; continue; }
    if (line.startsWith('|')) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const cells = lines[i].replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        if (!cells.every((c) => /^-+$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>` +
          body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('') +
          '</tbody></table>',
      );
      continue;
    }
    const box = /^- \[ \] (.*)$/.exec(line);
    if (box) { list.push(`<li class="box"><span class="tick"></span><span>${inline(box[1])}</span></li>`); i++; continue; }
    const step = /^(\d+)\. (.*)$/.exec(line);
    if (step) { flush(); out.push(`<p class="step"><b>${step[1]}</b><span>${inline(step[2])}</span></p>`); i++; continue; }
    if (line.trim() === '<!-- full-width -->') { flush(); out.push('<!--WIDE-->'); i++; continue; }
    if (line.trim() === '') { flush(); i++; continue; }
    flush();
    out.push(`<p${/^\s+/.test(line) ? ' class="cont"' : ''}>${inline(line.trim())}</p>`);
    i++;
  }
  flush();
  return out.join('\n');
}

const css = `
@page { size: A4; margin: 6mm 7mm; }
* { box-sizing: border-box; }
body { margin: 0; font: 10pt/1.2 "Liberation Sans", Arial, "DejaVu Sans", Helvetica, sans-serif; color: #0A1F1A; }
h1 { margin: 0; font-size: 17pt; color: #065A4B; line-height: 1.1; }
h1 + p { margin: 0.8mm 0 2mm; color: #3d5a52; border-bottom: 1.5pt solid #00E676; padding-bottom: 1.2mm; }
.cols { column-count: 2; column-gap: 6mm; }
h2 { margin: 2.2mm 0 0.8mm; font-size: 11pt; color: #065A4B; break-after: avoid; }
.cols h2:first-child { margin-top: 0; }
p { margin: 0 0 1mm; }
p.step { display: flex; gap: 1.8mm; }
p.step b { flex: none; width: 4.2mm; height: 4.2mm; border-radius: 50%; background: #065A4B; color: #fff; font-size: 8pt; text-align: center; line-height: 4.2mm; margin-top: 0.3mm; }
ul { list-style: none; margin: 0 0 0.8mm; padding: 0; }
li.box { display: flex; gap: 1.8mm; margin-bottom: 0.8mm; break-inside: avoid; }
.tick { flex: none; width: 3.4mm; height: 3.4mm; border: 1.2pt solid #065A4B; border-radius: 0.6mm; margin-top: 0.7mm; }
.wide ul { column-count: 2; column-gap: 6mm; }
table { width: 100%; border-collapse: collapse; margin: 0 0 1mm; }
tr { break-inside: avoid; }
th, td { border: 0.6pt solid #9bb5ad; padding: 0.5mm 1.4mm; text-align: left; vertical-align: top; font-size: 10pt; }
th { background: #F2F7F5; color: #065A4B; }
td:first-child { white-space: nowrap; }
.wide td:first-child { white-space: normal; }
.wide th:nth-child(1) { width: 30%; }
.wide th:nth-child(2) { width: 33%; }
code { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 9pt; background: #F2F7F5; padding: 0 0.5mm; }
pre { margin: 0.4mm 0 1.2mm 6mm; padding: 0.8mm 1.4mm; background: #0A1F1A; color: #e8f5ef; font: 8.5pt/1.2 "Liberation Mono", "DejaVu Sans Mono", monospace; white-space: pre-wrap; overflow-wrap: anywhere; border-radius: 0.8mm; break-inside: avoid; }
.blank { display: inline-block; width: 38mm; border-bottom: 0.8pt solid #0A1F1A; }
`;

export function pageHtml(md: string): string {
  // The title spans the page, sections 1 to 4 flow in two columns, and the rest runs full width.
  const body = markdownToHtml(md);
  const firstH2 = body.indexOf('<h2>');
  const [cols, wide] = body.slice(firstH2).split('<!--WIDE-->');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kabmeet video server: IT checklist</title><style>${css}</style></head><body>${body.slice(0, firstH2)}<div class="cols">${cols}</div><div class="wide">${wide ?? ''}</div></body></html>`;
}

async function main() {
  // Playwright is not a project dependency (it is large); it is found on the machine, e.g. through NODE_PATH.
  const { chromium } = createRequire(import.meta.url)('playwright') as {
    chromium: { launch(): Promise<{ newPage(): Promise<any>; close(): Promise<void> }> };
  };
  const md = readFileSync(path.join(root, 'docs/IT-CHECKLIST.md'), 'utf8');
  const html = pageHtml(md);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
    const doc = await PDFDocument.load(pdf);
    const pages = doc.getPageCount();
    if (pages !== 1) throw new Error(`The PDF has ${pages} pages, it must have exactly 1. Shorten docs/IT-CHECKLIST.md.`);
    doc.setTitle('Kabmeet video server: IT checklist');
    doc.setSubject(sourceFingerprint(md));
    writeFileSync(path.join(root, 'docs/IT-CHECKLIST.pdf'), await doc.save());
    console.log('Wrote docs/IT-CHECKLIST.pdf (1 page, A4).');
  } finally {
    await browser.close();
  }
}

if ((process.argv[1] ?? '').endsWith('build-it-checklist.ts')) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

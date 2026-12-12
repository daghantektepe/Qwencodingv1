/**
 * Derleme / dışa aktarma: proje belgelerini biçimini koruyarak TXT, Markdown, HTML, DOCX, EPUB 3 ve
 * (yazdırma için) kitap HTML'ine çevirir.
 *
 * Kaynak, editörün zengin metni (doc.contentHtml); editörün kendi şemasıyla ProseMirror düğümlerine
 * çözülür, böylece her biçim aynı yapıdan (başlık, kalın/italik/üstü çizili, liste, alıntı, ayraç) üretilir.
 * contentHtml olmayan eski belgelerde düz metnin her satırı bir paragraftır.
 */
import { createDocument, getSchema } from '@tiptap/core';
import { DOMSerializer, type Mark, type Node as PMNode } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignmentType,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import JSZip from 'jszip';

export type ExportFormat = 'txt' | 'md' | 'html' | 'docx' | 'epub' | 'pdf';

export const EXPORT_FORMATS: { id: ExportFormat; label: string; ext: string; mime: string }[] = [
  { id: 'docx', label: 'Word (.docx)', ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: 'epub', label: 'E-kitap (.epub)', ext: 'epub', mime: 'application/epub+zip' },
  { id: 'pdf', label: 'Baskı PDF (6×9 inç)', ext: 'pdf', mime: 'application/pdf' },
  { id: 'md', label: 'Markdown (.md)', ext: 'md', mime: 'text/markdown' },
  { id: 'html', label: 'Web sayfası (.html)', ext: 'html', mime: 'text/html' },
  { id: 'txt', label: 'Düz metin (.txt)', ext: 'txt', mime: 'text/plain' },
];

export type Chapter = { id: string; title: string; doc: PMNode; text: string };

let schemaCache: ReturnType<typeof getSchema> | null = null;
const schema = () => (schemaCache ??= getSchema([StarterKit]));

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function plainToHtml(text: string) {
  return String(text || '').split('\n').map((l) => `<p>${esc(l)}</p>`).join('');
}

/** Derlenecek belgeler, binder sırasıyla. scopeId: tüm proje ('all'), bir klasör ya da tek belge. */
export function collectChapters(tree: any[], scopeId = 'all'): Chapter[] {
  const out: Chapter[] = [];
  const add = (n: any) => {
    if (n.type === 'doc') {
      const html = n.contentHtml ?? plainToHtml(n.content);
      out.push({ id: n.id, title: n.title || 'Adsız', doc: createDocument(html, schema()), text: n.content || '' });
    }
    if (Array.isArray(n.children)) n.children.forEach(add);
  };
  const find = (nodes: any[]): any => {
    for (const n of nodes) {
      if (n.id === scopeId) return n;
      const hit = Array.isArray(n.children) ? find(n.children) : null;
      if (hit) return hit;
    }
    return null;
  };
  if (scopeId === 'all') tree.forEach(add);
  else {
    const root = find(tree);
    if (root) add(root);
  }
  return out;
}

// --- Düz metin ve Markdown ---------------------------------------------------

export function toText(projectName: string, chapters: Chapter[]) {
  const parts = chapters.map((c) => `${c.title}\n${'-'.repeat(c.title.length)}\n\n${c.text.split('\n').filter((l) => l.trim()).join('\n\n')}`);
  return `${projectName}\n${'='.repeat(projectName.length)}\n\n${parts.join('\n\n\n')}\n`;
}

function mdInline(node: PMNode) {
  let out = '';
  node.forEach((child) => {
    if (child.type.name === 'hardBreak') {
      out += '  \n';
      return;
    }
    let t = (child.text || '').replace(/([\\`*_[\]#])/g, '\\$1');
    const marks = child.marks.map((m) => m.type.name);
    if (marks.includes('code')) t = `\`${child.text}\``;
    if (marks.includes('bold')) t = `**${t}**`;
    if (marks.includes('italic')) t = `*${t}*`;
    if (marks.includes('strike')) t = `~~${t}~~`;
    out += t;
  });
  return out;
}

function mdBlock(node: PMNode, indent = ''): string {
  switch (node.type.name) {
    case 'paragraph':
      return indent + mdInline(node);
    case 'heading':
      return `${'#'.repeat(Math.min(6, (node.attrs.level || 2) + 1))} ${mdInline(node)}`;
    case 'blockquote': {
      const inner: string[] = [];
      node.forEach((c) => inner.push(mdBlock(c)));
      return inner.join('\n\n').split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');
    }
    case 'bulletList':
    case 'orderedList': {
      const lines: string[] = [];
      let i = node.attrs.start || 1;
      node.forEach((item) => {
        const bullet = node.type.name === 'bulletList' ? '- ' : `${i++}. `;
        const parts: string[] = [];
        item.forEach((c) => parts.push(mdBlock(c, '')));
        lines.push(indent + bullet + parts.join('\n' + indent + ' '.repeat(bullet.length)));
      });
      return lines.join('\n');
    }
    case 'codeBlock':
      return '```\n' + node.textContent + '\n```';
    case 'horizontalRule':
      return '* * *';
    default:
      return node.textContent;
  }
}

export function toMarkdown(projectName: string, chapters: Chapter[]) {
  const parts = chapters.map((c) => {
    const blocks: string[] = [];
    c.doc.forEach((b) => {
      const md = mdBlock(b);
      if (md.trim()) blocks.push(md);
    });
    return `## ${c.title}\n\n${blocks.join('\n\n')}`;
  });
  return `# ${projectName}\n\n${parts.join('\n\n---\n\n')}\n`;
}

// --- HTML (web sayfası, baskı PDF'i ve EPUB bölümleri) -----------------------

/** Bölüm gövdesi: editörün şemasıyla seri hâle getirilir (yalnızca şemadaki etiketler, güvenli). */
function chapterBodyHtml(c: Chapter) {
  const container = document.createElement('div');
  container.appendChild(DOMSerializer.fromSchema(schema()).serializeFragment(c.doc.content, { document }));
  return container.innerHTML;
}

/** Bölüm başlıkları h1; yazdırma ve web için ortak gövde. */
export function bookBodyHtml(chapters: Chapter[]) {
  return chapters.map((c) => `<section class="chapter"><h1>${esc(c.title)}</h1>${chapterBodyHtml(c)}</section>`).join('\n');
}

export function toHtml(projectName: string, chapters: Chapter[]) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>${esc(projectName)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; max-width: 42rem; margin: 3rem auto; padding: 0 1.25rem; line-height: 1.7; color: #222; }
  header h1 { text-align: center; font-weight: normal; font-size: 2.2rem; }
  .chapter h1 { margin-top: 3.5rem; font-size: 1.6rem; }
  blockquote { margin: 1rem 2rem; font-style: italic; color: #444; }
  hr { border: none; text-align: center; margin: 2rem 0; }
  hr::after { content: '* * *'; letter-spacing: 0.5rem; }
</style>
</head>
<body>
<header><h1>${esc(projectName)}</h1></header>
${bookBodyHtml(chapters)}
</body>
</html>
`;
}

// --- DOCX --------------------------------------------------------------------

function runsOf(node: PMNode): TextRun[] {
  const runs: TextRun[] = [];
  node.forEach((child) => {
    if (child.type.name === 'hardBreak') {
      runs.push(new TextRun({ text: '', break: 1 }));
      return;
    }
    const has = (name: string) => child.marks.some((m: Mark) => m.type.name === name);
    runs.push(new TextRun({ text: child.text || '', bold: has('bold'), italics: has('italic'), strike: has('strike'), font: has('code') ? 'Consolas' : undefined }));
  });
  return runs;
}

function docxBlocks(node: PMNode, out: Paragraph[], ctx: { quote?: boolean; list?: { ref: string; level: number } } = {}) {
  const indent = ctx.quote ? { left: 720, right: 720 } : undefined;
  switch (node.type.name) {
    case 'paragraph':
      out.push(new Paragraph({
        children: runsOf(node),
        indent,
        ...(ctx.list ? { numbering: { reference: ctx.list.ref, level: ctx.list.level } } : {}),
      }));
      return;
    case 'heading':
      out.push(new Paragraph({ children: runsOf(node), heading: node.attrs.level <= 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3 }));
      return;
    case 'blockquote':
      node.forEach((c) => docxBlocks(c, out, { ...ctx, quote: true }));
      return;
    case 'bulletList':
    case 'orderedList': {
      const ref = node.type.name === 'bulletList' ? 'bullets' : 'numbers';
      const level = ctx.list ? Math.min(ctx.list.level + 1, 2) : 0;
      node.forEach((item) => item.forEach((c) => docxBlocks(c, out, { ...ctx, list: { ref, level } })));
      return;
    }
    case 'horizontalRule':
      out.push(new Paragraph({ children: [new TextRun('* * *')], alignment: AlignmentType.CENTER }));
      return;
    default:
      out.push(new Paragraph({ children: [new TextRun(node.textContent)] }));
  }
}

export async function toDocx(projectName: string, chapters: Chapter[]): Promise<Uint8Array> {
  const children: Paragraph[] = [new Paragraph({ text: projectName, heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER })];
  for (const c of chapters) {
    children.push(new Paragraph({ text: c.title, heading: HeadingLevel.HEADING_1, pageBreakBefore: true }));
    c.doc.forEach((b) => docxBlocks(b, children));
  }
  const levels = (format: (typeof LevelFormat)[keyof typeof LevelFormat], text: (l: number) => string) =>
    [0, 1, 2].map((level) => ({ level, format, text: text(level), alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } } }));
  const doc = new Document({
    creator: 'OpenScriv',
    title: projectName,
    styles: { default: { document: { run: { font: 'Georgia', size: 24 } } } },
    numbering: {
      config: [
        { reference: 'bullets', levels: levels(LevelFormat.BULLET, (l) => ['•', '◦', '▪'][l]) },
        { reference: 'numbers', levels: levels(LevelFormat.DECIMAL, (l) => `%${l + 1}.`) },
      ],
    },
    sections: [{ children }],
  });
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());
}

// --- EPUB 3 ------------------------------------------------------------------

function xhtmlBody(c: Chapter) {
  const frag = DOMSerializer.fromSchema(schema()).serializeFragment(c.doc.content, { document });
  const xml = new XMLSerializer();
  return Array.from(frag.childNodes).map((n) => xml.serializeToString(n)).join('\n');
}

const XHTML = (title: string, body: string) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="tr" lang="tr">
<head><meta charset="utf-8" /><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css" /></head>
<body>
${body}
</body>
</html>
`;

export async function toEpub(projectName: string, chapters: Chapter[], { id, modified }: { id: string; modified: string }): Promise<Uint8Array> {
  const zip = new JSZip();
  // EPUB: mimetype ilk dosya ve sıkıştırılmamış olmalı.
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`);
  zip.file('OEBPS/style.css', `body { font-family: serif; line-height: 1.5; margin: 0 5%; }
h1 { text-align: center; margin: 2em 0 1.5em; page-break-before: always; }
p { margin: 0; text-indent: 1.5em; text-align: justify; }
h1 + p, blockquote p { text-indent: 0; }
blockquote { margin: 1em 2em; font-style: italic; }
hr { border: none; text-align: center; margin: 1.5em 0; }
`);
  const files = chapters.map((c, i) => ({ c, href: `chapter-${String(i + 1).padStart(3, '0')}.xhtml`, id: `ch${i + 1}` }));
  for (const f of files) zip.file(`OEBPS/${f.href}`, XHTML(f.c.title, `<section epub:type="chapter"><h1>${esc(f.c.title)}</h1>\n${xhtmlBody(f.c)}</section>`));
  zip.file('OEBPS/nav.xhtml', XHTML('İçindekiler', `<nav epub:type="toc" id="toc"><h1>İçindekiler</h1><ol>
${files.map((f) => `<li><a href="${f.href}">${esc(f.c.title)}</a></li>`).join('\n')}
</ol></nav>`));
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="tr">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:${esc(id)}</dc:identifier>
    <dc:title>${esc(projectName)}</dc:title>
    <dc:language>tr</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="css" href="style.css" media-type="text/css"/>
${files.map((f) => `    <item id="${f.id}" href="${f.href}" media-type="application/xhtml+xml"/>`).join('\n')}
  </manifest>
  <spine>
${files.map((f) => `    <itemref idref="${f.id}"/>`).join('\n')}
  </spine>
</package>
`);
  return zip.generateAsync({ type: 'uint8array', mimeType: 'application/epub+zip' });
}

/** Dosya adı önerisi: Windows'ta geçersiz karakterler değiştirilir, Türkçe harfler kalır. */
export function exportFileName(projectName: string, ext: string) {
  const base = String(projectName ?? '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'OpenScriv';
  return `${base}.${ext}`;
}

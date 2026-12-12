import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import CompileDialog from '../../src/components/CompileDialog.jsx';
import {
  collectChapters,
  exportFileName,
  toDocx,
  toEpub,
  toHtml,
  toMarkdown,
  toText,
} from '../../src/services/export/manuscript';
const { saveCompiledFile } = require('../../electron/compile.js');

// Faz C: dışa aktarma biçimi korur (başlık, kalın/italik, liste, alıntı) ve gerçek DOCX/EPUB üretir.

const tree = [
  {
    id: 'f1',
    type: 'folder',
    title: 'Kısım 1',
    children: [
      {
        id: 'd1',
        type: 'doc',
        title: 'Bölüm 1',
        content: 'Ara başlık\nKalın ve italik.\nmadde\nAlıntı',
        contentHtml: '<h2>Ara başlık</h2><p><strong>Kalın</strong> ve <em>italik</em>.</p><ul><li><p>madde</p></li></ul><blockquote><p>Alıntı</p></blockquote>',
      },
      { id: 'd2', type: 'doc', title: 'Bölüm 2', content: 'Eski düz metin\nikinci satır' },
    ],
  },
];

describe('manuscript exporters', () => {
  const chapters = () => collectChapters(tree);

  it('collects chapters in binder order and by scope', () => {
    expect(chapters().map((c) => c.title)).toEqual(['Bölüm 1', 'Bölüm 2']);
    expect(collectChapters(tree, 'd2').map((c) => c.id)).toEqual(['d2']);
    expect(collectChapters(tree, 'f1')).toHaveLength(2);
  });

  it('Markdown keeps headings, emphasis, lists, quotes and separate paragraphs', () => {
    const md = toMarkdown('Kış Masalı', chapters());
    expect(md).toContain('# Kış Masalı');
    expect(md).toContain('### Ara başlık');
    expect(md).toContain('**Kalın** ve *italik*.');
    expect(md).toContain('- madde');
    expect(md).toContain('> Alıntı');
    expect(md).toContain('Eski düz metin\n\nikinci satır');
  });

  it('HTML and plain text', () => {
    const html = toHtml('Kış Masalı', chapters());
    expect(html).toContain('<h1>Bölüm 1</h1><h2>Ara başlık</h2><p><strong>Kalın</strong> ve <em>italik</em>.</p>');
    expect(html).toContain('<p>Eski düz metin</p><p>ikinci satır</p>');
    expect(toText('Kış Masalı', chapters())).toContain('Bölüm 2\n-------\n\nEski düz metin\n\nikinci satır');
  });

  it('DOCX is a real Word document with bold, italic, list numbering and a page break per chapter', async () => {
    const zip = await JSZip.loadAsync(await toDocx('Kış Masalı', chapters()));
    const xml = await zip.file('word/document.xml')!.async('string');
    expect(xml).toContain('Kalın');
    expect(xml).toMatch(/<w:b\/>[\s\S]*?Kalın/);
    expect(xml).toMatch(/<w:i\/>[\s\S]*?italik/);
    expect(xml).toContain('<w:numPr>');
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(2);
    expect(zip.file('word/numbering.xml')).not.toBeNull();
  });

  it('EPUB 3: stored mimetype first, valid XHTML chapters, nav and spine', async () => {
    const bytes = await toEpub('Kış Masalı', chapters(), { id: 'p-1', modified: '2026-12-12T00:00:00Z' });
    // Dosya başı: yerel başlık, ad 'mimetype', sıkıştırma 0 (STORE)
    expect(new TextDecoder().decode(bytes.slice(30, 38))).toBe('mimetype');
    expect(bytes[8]).toBe(0);
    const zip = await JSZip.loadAsync(bytes);
    const opf = await zip.file('OEBPS/content.opf')!.async('string');
    expect(opf).toContain('<itemref idref="ch1"/>');
    expect(opf).toContain('<dc:language>tr</dc:language>');
    for (const name of ['OEBPS/chapter-001.xhtml', 'OEBPS/chapter-002.xhtml', 'OEBPS/nav.xhtml']) {
      const doc = new DOMParser().parseFromString(await zip.file(name)!.async('string'), 'application/xhtml+xml');
      expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    }
    expect(await zip.file('OEBPS/chapter-001.xhtml')!.async('string')).toContain('<strong');
  });

  it('suggests a file name that keeps Turkish letters', () => {
    expect(exportFileName('Test Romanı Çalışması', 'docx')).toBe('Test Romanı Çalışması.docx');
    expect(exportFileName('a/b:c?', 'epub')).toBe('a_b_c_.epub');
  });
});

describe('save-compiled-file (main)', () => {
  it('writes binary content byte for byte and offers the right extension', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'osc-'));
    const target = path.join(dir, 'out.docx');
    const dialog = vi.fn(async () => ({ canceled: false, filePath: target }));
    const bytes = new Uint8Array([0x50, 0x4b, 3, 4, 0, 255]);
    expect((await saveCompiledFile({ content: bytes, fileName: 'Kitap.docx', filterName: 'Word' }, dialog)).ok).toBe(true);
    expect([...fs.readFileSync(target)]).toEqual([...bytes]);
    expect(dialog).toHaveBeenCalledWith(expect.objectContaining({ defaultPath: 'Kitap.docx', filters: [{ name: 'Word', extensions: ['docx'] }] }));
  });
});

describe('CompileDialog', () => {
  afterEach(() => {
    delete (window as any).electronAPI;
  });

  it('builds DOCX in the renderer and saves it as binary with the project name', async () => {
    const saveCompiledFile = vi.fn().mockResolvedValue({ ok: true, path: 'C:/out/Kış Masalı.docx' });
    (window as any).electronAPI = { saveCompiledFile, invoke: vi.fn() };

    render(<CompileDialog open onClose={() => {}} tree={tree} projectId="p-42" projectName="Kış Masalı" />);
    fireEvent.click(screen.getByTestId('compile-run'));
    await waitFor(() => expect(saveCompiledFile).toHaveBeenCalled());
    const arg = saveCompiledFile.mock.calls[0][0];
    expect(arg.fileName).toBe('Kış Masalı.docx');
    expect(arg.content).toBeInstanceOf(Uint8Array);
    expect(arg.extensions).toEqual(['docx']);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 doküman derlendi'));
  });

  it('compiles only the draft folder by default, not research notes', async () => {
    const saveCompiledFile = vi.fn().mockResolvedValue({ ok: true, path: 'x' });
    (window as any).electronAPI = { saveCompiledFile, invoke: vi.fn() };
    const project = [
      { id: 'draft', type: 'folder', title: 'Taslak', children: [{ id: 'c1', type: 'doc', title: 'Bölüm', content: 'Hikâye' }] },
      { id: 'notes', type: 'folder', title: 'Araştırma & Notlar', children: [{ id: 'n1', type: 'doc', title: 'Not', content: 'GİZLİ NOT' }] },
    ];
    render(<CompileDialog open onClose={() => {}} tree={project} projectId="p" projectName="Kitap" />);
    fireEvent.change(screen.getByTestId('compile-format'), { target: { value: 'md' } });
    fireEvent.click(screen.getByTestId('compile-run'));
    await waitFor(() => expect(saveCompiledFile).toHaveBeenCalled());
    const md = saveCompiledFile.mock.calls[0][0].content as string;
    expect(md).toContain('Hikâye');
    expect(md).not.toContain('GİZLİ NOT');
  });

  it('prints PDF through the main-process printer', async () => {
    const invoke = vi.fn().mockResolvedValue({ ok: true, path: 'C:/out/k.pdf' });
    (window as any).electronAPI = { saveCompiledFile: vi.fn(), invoke };
    render(<CompileDialog open onClose={() => {}} tree={tree} projectId="p" projectName="Kitap" />);
    fireEvent.change(screen.getByTestId('compile-format'), { target: { value: 'pdf' } });
    fireEvent.click(screen.getByTestId('compile-run'));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith('pdf:print-vector', expect.objectContaining({ presetKey: 'novel6x9', targetPath: 'Kitap.pdf' })));
    expect(invoke.mock.calls[0][1].htmlContent).toContain('<section class="chapter"><h1>Bölüm 1</h1>');
  });
});

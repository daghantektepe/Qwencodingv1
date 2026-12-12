import React, { useState, useMemo, useEffect } from 'react';
import './CompileDialog.css';

/**
 * CompileDialog — Projeyi Derle ve Dışa Aktar sihirbazı (Faz 31).
 *
 * p31-s7: Entegrasyon smoke testi `data-testid="compile-dialog"` arar; bu
 * testid DİYALOG AÇIKKEN kök node'da bulunur (kapalıyken render edilmez).
 * App.tsx'teki compile-button tıklaması open=true getirir → dialog DOM'a girer.
 *
 * props:
 *   open: boolean
 *   onClose: () => void
 *   tree: TreeNode[]                       — kapsam seçimi için
 *   onCompile: (options) => void|Promise   — derleme tetikleme
 */

// Dışa aktarıcılar (docx, jszip) yalnızca derlerken yüklenir; liste burada sabit tutulur.
const FORMATS = [
  { id: 'docx', label: 'Word (.docx)', ext: 'docx', filter: 'Word Belgesi' },
  { id: 'epub', label: 'E-kitap (.epub)', ext: 'epub', filter: 'EPUB E-kitap' },
  { id: 'pdf', label: 'Baskı PDF (6×9 inç)', ext: 'pdf', filter: 'PDF' },
  { id: 'md', label: 'Markdown (.md)', ext: 'md', filter: 'Markdown' },
  { id: 'html', label: 'Web sayfası (.html)', ext: 'html', filter: 'HTML' },
  { id: 'txt', label: 'Düz metin (.txt)', ext: 'txt', filter: 'Metin' },
];

async function buildExport(format, tree, scopeId, projectName, projectId) {
  const x = await import('../services/export/manuscript.ts');
  const chapters = x.collectChapters(tree, scopeId);
  if (!chapters.length) throw new Error('Derlenecek doküman bulunamadı.');
  const content =
    format === 'docx' ? await x.toDocx(projectName, chapters)
    : format === 'epub' ? await x.toEpub(projectName, chapters, { id: projectId, modified: new Date().toISOString().replace(/\.\d+Z$/, 'Z') })
    : format === 'pdf' ? x.bookBodyHtml(chapters)
    : format === 'md' ? x.toMarkdown(projectName, chapters)
    : format === 'html' ? x.toHtml(projectName, chapters)
    : x.toText(projectName, chapters);
  return { content, count: chapters.length, fileName: x.exportFileName(projectName, FORMATS.find((f) => f.id === format).ext) };
}

function collectScopeOptions(tree) {
  const options = [{ id: 'all', label: 'Tüm Proje' }];
  const walk = (nodes, depth) => {
    for (const n of nodes) {
      options.push({ id: n.id, label: `${' '.repeat(depth * 2)}${n.title}` });
      if (n.children) walk(n.children, depth + 1);
    }
  };
  walk(tree || [], 0);
  return options;
}

export default function CompileDialog({ open, onClose, tree, onCompile, projectId = 'default', projectName = 'OpenScriv Projesi' }) {
  const [format, setFormat] = useState('docx');
  // Varsayılan kapsam taslak klasörü (araştırma/notlar kitaba girmesin); yoksa tüm proje.
  const draftId = (tree || []).find((n) => n.type === 'folder' && /taslak|manuscript|draft/i.test(n.title || ''))?.id;
  const [scopeId, setScopeId] = useState(draftId || 'all');
  const [busy, setBusy] = useState(false);
  // { ok: boolean, message: string } | null
  const [result, setResult] = useState(null);

  const scopeOptions = useMemo(() => collectScopeOptions(tree), [tree]);

  useEffect(() => {
    if (open) setResult(null);
  }, [open]);

  if (!open) return null;

  const handleCompile = async () => {
    setBusy(true);
    setResult(null);
    try {
      if (onCompile) {
        await onCompile({ format, scopeId });
        setResult({ ok: true, message: '✓ Derleme tamamlandı.' });
        return;
      }
      const api = typeof window !== 'undefined' ? (window.electronAPI || window.api) : null;
      if (!api?.saveCompiledFile || !api?.invoke) {
        setResult({ ok: false, message: 'Derleme yalnızca masaüstü uygulamasında kullanılabilir.' });
        return;
      }
      const built = await buildExport(format, tree || [], scopeId, projectName, projectId);
      const fmt = FORMATS.find((f) => f.id === format);
      const saved = format === 'pdf'
        ? await api.invoke('pdf:print-vector', { htmlContent: built.content, presetKey: 'novel6x9', targetPath: built.fileName })
        : await api.saveCompiledFile({ content: built.content, fileName: built.fileName, filterName: fmt.filter, extensions: [fmt.ext] });
      if (saved?.canceled) return;
      if (!saved?.ok) throw new Error(saved?.error || 'Dosya kaydedilemedi.');
      setResult({ ok: true, message: `✓ ${built.count} doküman derlendi: ${saved.path}` });
    } catch (err) {
      setResult({ ok: false, message: err.message || 'Derleme başarısız.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="compile-overlay"
      data-testid="compile-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Proje Derle"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="compile-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="compile-dialog">
        <header className="compile-dialog__head">
          <h2>Derle ve Dışa Aktar</h2>
          <button type="button" className="compile-dialog__close" onClick={onClose} aria-label="Kapat">
            ×
          </button>
        </header>

        <div className="compile-dialog__body">
          <label className="compile-field">
            <span>Dışa Aktarma Biçimi</span>
            <select
              className="compile-select"
              value={format}
              data-testid="compile-format"
              onChange={(e) => setFormat(e.target.value)}
            >
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="compile-field">
            <span>Kapsam</span>
            <select
              className="compile-select"
              value={scopeId}
              data-testid="compile-scope"
              onChange={(e) => setScopeId(e.target.value)}
            >
              {scopeOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {result && (
            <p
              className={result.ok ? 'compile-done' : 'compile-error'}
              role="status"
              style={result.ok ? undefined : { color: 'var(--danger, #b3261e)' }}
            >
              {result.message}
            </p>
          )}
        </div>

        <footer className="compile-dialog__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Vazgeç
          </button>
          <button
            type="button"
            className="btn btn--primary"
            data-testid="compile-run"
            disabled={busy}
            onClick={handleCompile}
          >
            {busy ? 'Derleniyor…' : 'Derle'}
          </button>
        </footer>
      </section>
    </div>
  );
}

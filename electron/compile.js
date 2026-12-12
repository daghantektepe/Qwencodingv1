/**
 * OpenScriv - Derlenmiş dosyayı kaydetme (main process)
 *
 * Biçimler (DOCX, EPUB, Markdown, HTML, TXT) renderer'da editörün şemasıyla üretilir
 * (src/services/export/manuscript.ts); main yalnızca kullanıcının seçtiği yere yazar.
 * PDF, pdfPrinter.cjs'in 'pdf:print-vector' kanalıyla basılır.
 *
 * IPC Kanalı:
 *   'save-compiled-file' → { content: string | Uint8Array, fileName, filterName?, extensions? } => { ok, path?, canceled?, error? }
 */

const path = require('path');
const fs = require('fs/promises');
const electron = require('electron');
// Düz Node'da (testler) require('electron') API değil, binary yolunu döndürür.
const { ipcMain, dialog } = typeof electron === 'object' ? electron : {};

/**
 * Hedef her zaman kullanıcının kaydetme penceresinden gelir; renderer'ın verdiği ad yalnızca öneridir.
 * İkili içerik (DOCX/EPUB) Uint8Array olarak gelir ve olduğu gibi yazılır; metin UTF-8 yazılır.
 */
async function saveCompiledFile(payload, showSaveDialog) {
  const { content, fileName, filterName = 'Tüm Dosyalar', extensions } = payload || {};
  if (!fileName) throw new Error('save-compiled-file: fileName zorunludur.');
  const ext = path.extname(String(fileName)).slice(1);
  const result = await showSaveDialog({
    title: 'Derlenmiş Projeyi Kaydet',
    defaultPath: path.basename(String(fileName)),
    filters: [{ name: filterName, extensions: Array.isArray(extensions) && extensions.length ? extensions : ext ? [ext] : ['*'] }],
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  if (content instanceof Uint8Array) await fs.writeFile(result.filePath, Buffer.from(content));
  else await fs.writeFile(result.filePath, String(content ?? ''), 'utf8');
  return { ok: true, path: result.filePath };
}

ipcMain?.handle('save-compiled-file', async (_evt, payload) => {
  try {
    return await saveCompiledFile(payload, (opts) => dialog.showSaveDialog(opts));
  } catch (err) {
    console.error('[compile] save-compiled-file hatası:', err);
    return { ok: false, error: err.message };
  }
});

module.exports = { saveCompiledFile };

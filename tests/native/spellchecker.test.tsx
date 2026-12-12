import { describe, it, expect } from 'vitest';

const { SpellcheckerManager, levenshteinDistance } = require('../../electron/spellchecker.cjs');

describe('Phase 115: Native Spellchecker & Custom Dictionary', () => {
  it('Levenshtein mesafesini doğru hesaplar', () => {
    expect(levenshteinDistance('kitap', 'kitap')).toBe(0);
    expect(levenshteinDistance('kitap', 'katap')).toBe(1);
    expect(levenshteinDistance('roman', 'zaman')).toBe(2);
  });

  it('SpellcheckerManager dahili sözlük ve öneri üretimini doğru yönetir', () => {
    const mgr = new SpellcheckerManager();

    // Doğru kelimeler
    expect(mgr.checkSpelling('kurgu')).toBe(true);
    expect(mgr.checkSpelling('karakter')).toBe(true);

    // Yanlış yazım ve öneri
    expect(mgr.checkSpelling('tasllak')).toBe(false);
    const suggestions = mgr.getSuggestions('tasllak');
    expect(suggestions).toContain('taslak');

    // Özel sözlüğe ekleme
    expect(mgr.checkSpelling('daghantektepe')).toBe(false);
    mgr.addCustomWord('daghantektepe');
    expect(mgr.checkSpelling('daghantektepe')).toBe(true);
    expect(mgr.getCustomWords()).toContain('daghantektepe');
  });
});

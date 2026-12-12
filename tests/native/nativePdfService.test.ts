/**
 * Tests for Native Chromium Vector PDF & Typeset Printing
 * Phase 111: Yerel Chromium Vektörel PDF ve Matbaa Baskı Motoru (printToPDF)
 */

import { describe, it, expect } from 'vitest';

const { BOOK_PAGE_PRESETS } = require('../../electron/pdfPrinter.cjs');

describe('Phase 111: Native Chromium Vector PDF & Print Engine', () => {
  it('provides standard trade paperback and literary page presets', () => {
    expect(BOOK_PAGE_PRESETS.novel6x9).toBeDefined();
    expect(BOOK_PAGE_PRESETS.novel6x9.pageSize).toEqual({ width: 6.0, height: 9.0 });
    // İç kenar boşluğu (Gutter margin) en az 0.85" olmalı (cilt dikişi için)
    expect(BOOK_PAGE_PRESETS.novel6x9.margins.left).toBeGreaterThanOrEqual(0.85);

    expect(BOOK_PAGE_PRESETS.a5).toBeDefined();
    expect(BOOK_PAGE_PRESETS.a4).toBeDefined();
  });
});

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { computeLineDiff } from '../../src/services/diff/textDiffEngine';
import { getCodexStore, resetCodexStore } from '../../src/services/codexStore';

describe('Phase 50: Stress & Recovery Automated Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetCodexStore();
  });

  describe('Large Text Diff Stress', () => {
    it('computes line diff between two 500-line manuscripts quickly', () => {
      const originalLines = Array.from({ length: 500 }, (_, i) => `Paragraf ${i}: Orijinal taslak metni.`);
      const modifiedLines = Array.from({ length: 500 }, (_, i) =>
        i % 5 === 0 ? `Paragraf ${i}: Revize edilmiş yeni ifade.` : `Paragraf ${i}: Orijinal taslak metni.`
      );

      const oldText = originalLines.join('\n');
      const newText = modifiedLines.join('\n');

      const startTime = performance.now();
      const diffLines = computeLineDiff(oldText, newText);
      const elapsed = performance.now() - startTime;

      expect(diffLines.length).toBeGreaterThan(0);
      expect(elapsed).toBeLessThan(500);
    });
  });

  describe('Store Resilience Under Rapid Cycles', () => {
    it('handles 50 rapid add character operations without inconsistent state', () => {
      const codex = getCodexStore();

      for (let i = 0; i < 50; i++) {
        codex.dispatch({
          type: 'ADD_CHARACTER',
          payload: {
            name: `Character ${i}`,
            role: 'supporting',
          },
        });
      }

      const characters = codex.getState().characters;
      expect(characters.length).toBe(50);
    });
  });
});

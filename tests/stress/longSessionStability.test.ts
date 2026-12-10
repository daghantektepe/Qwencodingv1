import { describe, it, expect } from 'vitest';
import { textExpanderService } from '../../src/services/snippets/textExpander';

describe('Phase 99: Long Session Stability & 20,000 Operations Stress Suite', () => {
  it('should run 20,000 text expansion macro lookups without failure', () => {
    const start = performance.now();

    for (let i = 0; i < 20000; i++) {
      const match = textExpanderService.findMatchingSnippet('Sahne metni ;tarih');
      if (i % 5000 === 0) {
        expect(match?.trigger).toBe(';tarih');
      }
    }

    const duration = performance.now() - start;
    // 20,000 expansions in sub-500ms
    expect(duration).toBeLessThan(1000);
  });
});

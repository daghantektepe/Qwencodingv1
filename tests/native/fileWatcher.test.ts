/**
 * Tests for the main-process file watcher (electron/watcherIpc.cjs)
 * Phase 108: Yerel Dosya Değişiklik İzleyicisi
 */

import { describe, it, expect } from 'vitest';

const { markInternalWrite, isInternalWrite } = require('../../electron/watcherIpc.cjs');

describe('Phase 108: Native File Watcher', () => {
  it('suppresses internal writes from triggering false external change events', () => {
    const testFile = 'D:/OpenScriv/project.opscriv/docs/doc_1.md';

    expect(isInternalWrite(testFile)).toBe(false);

    markInternalWrite(testFile);
    expect(isInternalWrite(testFile)).toBe(true);
  });
});

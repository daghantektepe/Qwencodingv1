import { describe, it, expect } from 'vitest';
const { getSystemThemeInfo } = require('../../electron/themeIpc.cjs');

describe('Phase 116: OS Theme & Accent Color Sync', () => {
  it('Electron backend getSystemThemeInfo geçerli tema objesi döner', () => {
    const info = getSystemThemeInfo();
    expect(info).toHaveProperty('isDark');
    expect(info).toHaveProperty('themeSource');
    expect(info).toHaveProperty('accentColor');
  });
});

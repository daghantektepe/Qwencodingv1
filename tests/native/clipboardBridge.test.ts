import { describe, it, expect } from 'vitest';
const { cleanExternalHtml } = require('../../electron/clipboardIpc.cjs');

describe('Phase 114: Native Clipboard & Rich Media Bridge', () => {
  it('Microsoft Word artıklarını, mso stillerini ve özel tagleri temizler', () => {
    const dirtyHtml = `
      <!--[if gte mso 9]><xml><w:WordDocument></w:WordDocument></xml><![endif]-->
      <style> p.MsoNormal { mso-style-name:Normal; } </style>
      <p class="MsoNormal" style="mso-margin-top-alt:auto;">
        Bu bir <span style="mso-spacerun:yes">test</span> metnidir.<o:p></o:p>
      </p>
    `;

    const cleaned = cleanExternalHtml(dirtyHtml);
    expect(cleaned).not.toContain('<!--');
    expect(cleaned).not.toContain('<style>');
    expect(cleaned).not.toContain('MsoNormal');
    expect(cleaned).not.toContain('<o:p>');
    expect(cleaned).toContain('Bu bir');
  });
});

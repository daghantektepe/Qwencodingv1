/**
 * Tests for Auto-Updater & Sürüm Bütünlük Kontrolü
 * Phase 112: Otomatik Güncelleyici (Auto-Updater) ve Sürüm Bütünlük Kontrolü
 */

import { describe, it, expect } from 'vitest';

const { compareSemver, verifySha256 } = require('../../electron/updater.cjs');

describe('Phase 112: Auto-Updater & SHA-256 Verification', () => {
  it('correctly compares semantic version numbers', () => {
    expect(compareSemver('2.0.0', '2.1.0')).toBe(1); // latest is newer
    expect(compareSemver('v2.0.0', 'v2.0.0')).toBe(0); // identical
    expect(compareSemver('2.2.0', '2.1.5')).toBe(-1); // current is newer
    expect(compareSemver('2.0.1', '2.0.2')).toBe(1);
  });

  it('validates SHA-256 integrity checksum of downloaded package buffer', () => {
    const crypto = require('crypto');
    const content = 'OpenScriv v2.1.0 Setup Binary Content';
    const validHash = crypto.createHash('sha256').update(content).digest('hex');

    expect(verifySha256(content, validHash)).toBe(true);
    expect(verifySha256(content, 'tampered_or_invalid_hash')).toBe(false);
  });
});

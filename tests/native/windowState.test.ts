/**
 * Tests for WindowState Keeper & Multi-Monitor Resilience
 * Phase 104: Pencere Konumu, Boyutu ve Çoklu Monitör Durum Hafızası
 */

import { describe, it, expect } from 'vitest';

// Import pure utility function logic from windowState.cjs
const { isInsideDisplays } = require('../../electron/windowState.cjs');

describe('Phase 104: WindowState Keeper & Multi-Monitor Resilience', () => {
  const mockDisplays = [
    { bounds: { x: 0, y: 0, width: 1920, height: 1080 } }, // Primary screen
    { bounds: { x: 1920, y: 0, width: 2560, height: 1440 } }, // Secondary 2K monitor
  ];

  it('detects when saved window bounds fall safely within primary screen', () => {
    const insidePrimary = isInsideDisplays({ x: 200, y: 150, width: 1280, height: 800 }, mockDisplays);
    expect(insidePrimary).toBe(true);
  });

  it('detects when saved window bounds fall inside secondary monitor', () => {
    const insideSecondary = isInsideDisplays({ x: 2100, y: 100, width: 1400, height: 900 }, mockDisplays);
    expect(insideSecondary).toBe(true);
  });

  it('detects off-screen windows when external monitor was disconnected', () => {
    const singleDisplay = [mockDisplays[0]]; // Secondary unplugged
    const offScreenBounds = { x: 2100, y: 100, width: 1280, height: 800 };

    const isValid = isInsideDisplays(offScreenBounds, singleDisplay);
    expect(isValid).toBe(false);
  });

  it('handles invalid or undefined bounds safely', () => {
    expect(isInsideDisplays(null, mockDisplays)).toBe(false);
    expect(isInsideDisplays(undefined, mockDisplays)).toBe(false);
    expect(isInsideDisplays({ x: 'invalid', y: 0 } as any, mockDisplays)).toBe(false);
  });
});

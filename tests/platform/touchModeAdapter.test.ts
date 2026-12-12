import { describe, it, expect, beforeEach } from 'vitest';
import { touchModeAdapter } from '../../src/services/platform/touchModeAdapter';

describe('Phase 98: Cross-Platform & Touch Mode Suite', () => {
  beforeEach(() => {
    touchModeAdapter.setTouchMode(false);
  });

  describe('TouchModeAdapter Service', () => {
    it('should toggle touch mode and update document.body class', () => {
      expect(touchModeAdapter.getSnapshot().touchModeEnabled).toBe(false);
      expect(document.body.classList.contains('touch-mode-active')).toBe(false);

      // Enable touch mode
      touchModeAdapter.setTouchMode(true);
      expect(touchModeAdapter.getSnapshot().touchModeEnabled).toBe(true);
      expect(document.body.classList.contains('touch-mode-active')).toBe(true);

      // Toggle off
      touchModeAdapter.toggleTouchMode();
      expect(touchModeAdapter.getSnapshot().touchModeEnabled).toBe(false);
      expect(document.body.classList.contains('touch-mode-active')).toBe(false);
    });

    it('should provide operating system detection property', () => {
      const state = touchModeAdapter.getSnapshot();
      expect(['windows', 'macos', 'linux', 'unknown']).toContain(state.operatingSystem);
      expect(typeof state.isTouchHardwareDetected).toBe('boolean');
    });
  });
});

import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// ProseMirror (TipTap editörü) jsdom'da olmayan yerleşim API'lerini çağırır.
const emptyRect = () => new DOMRect(0, 0, 0, 0);
const emptyRects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
Range.prototype.getBoundingClientRect ??= emptyRect;
Range.prototype.getClientRects ??= emptyRects;
// Text has no layout API in the DOM typings either; jsdom lacks it at runtime.
const textProto = Text.prototype as Text & Pick<Range, 'getBoundingClientRect' | 'getClientRects'>;
textProto.getBoundingClientRect ??= emptyRect;
textProto.getClientRects ??= emptyRects;
document.elementFromPoint ??= () => null;

// Mock canvas getContext for tests
HTMLCanvasElement.prototype.getContext = vi.fn().mockImplementation(() => ({
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  beginPath: vi.fn(),
  closePath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  fill: vi.fn(),
  arc: vi.fn(),
  fillText: vi.fn(),
  strokeText: vi.fn(),
  measureText: vi.fn().mockReturnValue({ width: 0 }),
  setTransform: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  rotate: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  createLinearGradient: vi.fn().mockReturnValue({
    addColorStop: vi.fn(),
  }),
  createRadialGradient: vi.fn().mockReturnValue({
    addColorStop: vi.fn(),
  }),
  drawImage: vi.fn(),
  getImageData: vi.fn().mockReturnValue({
    data: new Uint8ClampedArray(0),
  }),
  putImageData: vi.fn(),
  canvas: {
    width: 800,
    height: 600,
  },
})) as any;

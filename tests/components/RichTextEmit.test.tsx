import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RichText, { flushPendingEdits } from '../../src/components/RichText.jsx';

// Faz B: uzun belgede her tuşta getHTML/getText yapılmaz; değişiklik yazmaya ara verilince bildirilir.
// Kayıt ve kapanış öncesi flushPendingEdits() ile, belge değişince (unmount) bekleyen hemen bildirilir.

type Surface = HTMLElement & { editor: any };
const surface = () => screen.getByRole('textbox') as Surface;
const doc = { id: 'd1', content: 'eski', contentHtml: '<p>eski</p>' };

describe('RichText değişiklik bildirimi', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('her tuşta değil, yazmaya ara verilince bir kez bildirir', () => {
    const onChange = vi.fn();
    render(<RichText doc={doc} onChange={onChange} ariaLabel="ed" />);
    act(() => {
      surface().editor.chain().focus('end').insertContent(' bir').run();
      surface().editor.chain().focus('end').insertContent(' iki').run();
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('d1', 'eski bir iki', '<p>eski bir iki</p>');
  });

  it('flushPendingEdits bekleyen düzenlemeyi hemen bildirir (kayıt/kapanış öncesi)', () => {
    const onChange = vi.fn();
    render(<RichText doc={doc} onChange={onChange} ariaLabel="ed" />);
    act(() => surface().editor.chain().focus('end').insertContent(' son').run());
    act(() => flushPendingEdits());
    expect(onChange).toHaveBeenCalledWith('d1', 'eski son', '<p>eski son</p>');
    act(() => vi.advanceTimersByTime(300));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('editör kapanırken (belge değişimi) bekleyen düzenlemeyi kaybetmez', () => {
    const onChange = vi.fn();
    const { unmount } = render(<RichText doc={doc} onChange={onChange} ariaLabel="ed" />);
    act(() => surface().editor.chain().focus('end').insertContent(' kapanış').run());
    unmount();
    expect(onChange).toHaveBeenCalledWith('d1', 'eski kapanış', '<p>eski kapanış</p>');
  });
});

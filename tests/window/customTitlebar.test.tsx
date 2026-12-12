/**
 * Tests for the in-page titlebar (window buttons are drawn by the OS, UX-13)
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { CustomTitlebar } from '../../src/components/Window/CustomTitlebar';

describe('In-page titlebar', () => {
  beforeEach(() => {
    window.electronAPI = {
      invoke: vi.fn(async (channel: string) => {
        if (channel === 'window:get-platform') return { platform: 'win32' };
        return { ok: true };
      }),
    } as any;
  });

  it('renders titlebar with project name and brand', () => {
    render(<CustomTitlebar projectName="Benim Şaheser Romanım" />);

    expect(screen.getByTestId('custom-titlebar')).toBeInTheDocument();
    expect(screen.getByText('Benim Şaheser Romanım')).toBeInTheDocument();
  });

  it('renders active document badge when provided', () => {
    render(<CustomTitlebar activeDocTitle="Bölüm 3: Keşif" />);

    expect(screen.getByTestId('titlebar-doc-badge')).toBeInTheDocument();
    expect(screen.getByText(/Bölüm 3: Keşif/)).toBeInTheDocument();
  });

  it('displays dirty indicator dot when changes are unsaved', () => {
    const { rerender } = render(<CustomTitlebar isDirty={false} />);
    expect(screen.queryByTestId('titlebar-dirty-dot')).not.toBeInTheDocument();

    rerender(<CustomTitlebar isDirty={true} />);
    expect(screen.getByTestId('titlebar-dirty-dot')).toBeInTheDocument();
  });

  it('leaves window buttons to the OS: only the app-menu button on Windows', () => {
    render(<CustomTitlebar projectName="OpenScriv" overridePlatform="win32" />);

    expect(screen.getByTestId('titlebar-drag-region')).toBeInTheDocument();
    const buttons = screen.getByTestId('custom-titlebar').querySelectorAll('button');
    expect([...buttons].map((b) => b.getAttribute('aria-label'))).toEqual(['Uygulama menüsü']);
    expect(screen.queryByLabelText('Kapat')).not.toBeInTheDocument();
  });

  it('reserves room for macOS traffic lights and has no in-page buttons on darwin', () => {
    render(<CustomTitlebar overridePlatform="darwin" />);

    expect(screen.getByTestId('custom-titlebar')).toHaveClass('platform-darwin');
    expect(screen.getByTestId('custom-titlebar').querySelectorAll('button')).toHaveLength(0);
  });

  it('opens the app menu from the button and from a lone Alt press, not from Alt+key', () => {
    render(<CustomTitlebar overridePlatform="win32" />);
    const invoke = window.electronAPI!.invoke as any;
    const menuCalls = () => invoke.mock.calls.filter((c: any[]) => c[0] === 'window:show-app-menu').length;

    fireEvent.click(screen.getByTestId('titlebar-menu-btn'));
    expect(menuCalls()).toBe(1);

    fireEvent.keyDown(window, { key: 'Alt' });
    fireEvent.keyUp(window, { key: 'Alt' });
    expect(menuCalls()).toBe(2);

    fireEvent.keyDown(window, { key: 'Alt' });
    fireEvent.keyDown(window, { key: 'Tab', altKey: true });
    fireEvent.keyUp(window, { key: 'Alt' });
    expect(menuCalls()).toBe(2);
  });

  it('picks up the platform from the main process', async () => {
    (window.electronAPI!.invoke as any).mockImplementation(async (channel: string) =>
      channel === 'window:get-platform' ? { platform: 'linux' } : { ok: true });
    render(<CustomTitlebar />);

    await waitFor(() => expect(screen.getByTestId('custom-titlebar')).toHaveClass('platform-linux'));
  });
});

describe('Window button colours follow the app theme', () => {
  it('applyTheme sends the header/text colours of the theme to the main process', async () => {
    // theme.js has no type declarations; a non-literal specifier keeps this file type-clean.
    const { applyTheme, THEMES } = await import('../../src/theme.js' as string);
    const invoke = vi.fn(async () => ({ ok: true }));
    window.electronAPI = { invoke } as any;

    applyTheme('midnight-velvet');

    expect(invoke).toHaveBeenCalledWith('window:set-titlebar-overlay', {
      color: THEMES['midnight-velvet']['--bg-header'],
      symbolColor: THEMES['midnight-velvet']['--text-primary'],
    });
  });
});

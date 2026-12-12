import { describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
const { createUpdater, RELEASES_URL } = require('../../electron/updater.cjs');

// Faz C: uygulama içi güncelleme akışı (electron-updater sahte; diyalog yanıtları kontrollü).

function setup({ packaged = true, env = {}, answers = [] as number[] } = {}) {
  const autoUpdater = Object.assign(new EventEmitter(), {
    checkForUpdates: vi.fn(async () => ({})),
    downloadUpdate: vi.fn(async () => []),
    quitAndInstall: vi.fn(),
    autoDownload: true,
    autoInstallOnAppQuit: false,
  });
  const win = { isDestroyed: () => false, setProgressBar: vi.fn(), close: vi.fn() };
  const dialog = { showMessageBox: vi.fn(async () => ({ response: answers.shift() ?? 1 })) };
  const shell = { openExternal: vi.fn() };
  const timers: Array<() => void> = [];
  const updater = createUpdater({
    app: { isPackaged: packaged, getVersion: () => '2.2.0' },
    autoUpdater,
    dialog,
    shell,
    getMainWindow: () => win,
    env,
    argv: [],
    setTimeout: (fn: () => void) => timers.push(fn),
  });
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return { updater, autoUpdater, win, dialog, shell, timers, flush };
}

describe('updater', () => {
  it('is off in the portable build and in development; manual check opens the download page', async () => {
    for (const s of [setup({ env: { PORTABLE_EXECUTABLE_DIR: 'C:/x' }, answers: [0] }), setup({ packaged: false, answers: [0] })]) {
      expect(s.updater.enabled).toBe(false);
      expect(s.timers).toHaveLength(0);
      await s.updater.checkForUpdates();
      expect(s.autoUpdater.checkForUpdates).not.toHaveBeenCalled();
      expect(s.shell.openExternal).toHaveBeenCalledWith(RELEASES_URL);
    }
  });

  it('checks silently after startup and asks before downloading', async () => {
    const s = setup({ answers: [0] });
    expect(s.autoUpdater.autoDownload).toBe(false);
    s.timers[0]();
    expect(s.autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);

    s.autoUpdater.emit('update-available', { version: '2.3.0' });
    await s.flush();
    expect(s.dialog.showMessageBox).toHaveBeenCalledWith(s.win, expect.objectContaining({ message: 'OpenScriv 2.3.0 hazır.' }));
    expect(s.autoUpdater.downloadUpdate).toHaveBeenCalledTimes(1);

    s.autoUpdater.emit('download-progress', { percent: 40 });
    expect(s.win.setProgressBar).toHaveBeenLastCalledWith(0.4);
  });

  it('does not download when the user says later', async () => {
    const s = setup({ answers: [1] });
    s.autoUpdater.emit('update-available', { version: '2.3.0' });
    await s.flush();
    expect(s.autoUpdater.downloadUpdate).not.toHaveBeenCalled();
  });

  it('restart closes the window first (save guard) and installs only after all windows closed', async () => {
    const s = setup({ answers: [0] });
    expect(s.updater.onAllWindowsClosed()).toBe(false); // normal kapanış: kurulum yok
    s.autoUpdater.emit('update-downloaded', { version: '2.3.0' });
    await s.flush();
    expect(s.win.close).toHaveBeenCalled();
    expect(s.autoUpdater.quitAndInstall).not.toHaveBeenCalled();
    expect(s.updater.onAllWindowsClosed()).toBe(true);
    expect(s.autoUpdater.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it('"install on quit" leaves the app running; the update installs at the next normal quit', async () => {
    const s = setup({ answers: [1] });
    expect(s.autoUpdater.autoInstallOnAppQuit).toBe(true);
    s.autoUpdater.emit('update-downloaded', { version: '2.3.0' });
    await s.flush();
    expect(s.win.close).not.toHaveBeenCalled();
    expect(s.updater.onAllWindowsClosed()).toBe(false);
  });

  it('manual check reports "up to date" and errors; silent check stays quiet', async () => {
    const s = setup();
    s.autoUpdater.emit('update-not-available', {});
    s.autoUpdater.emit('error', new Error('net'));
    expect(s.dialog.showMessageBox).not.toHaveBeenCalled();

    await s.updater.checkForUpdates();
    s.autoUpdater.emit('update-not-available', {});
    expect(s.dialog.showMessageBox).toHaveBeenLastCalledWith(s.win, expect.objectContaining({ message: 'En güncel sürümü kullanıyorsunuz (2.2.0).' }));

    await s.updater.checkForUpdates();
    s.autoUpdater.emit('error', new Error('ağ yok'));
    expect(s.dialog.showMessageBox).toHaveBeenLastCalledWith(s.win, expect.objectContaining({ title: 'Güncelleme denetlenemedi' }));
  });
});

/**
 * Uygulama içi güncelleme (electron-updater + GitHub Releases).
 *
 * Akış: açılıştan ~10 sn sonra sessiz denetim (ve Yardım > Güncellemeleri denetle); yeni sürüm varsa
 * indirmeden önce sorulur, ilerleme görev çubuğunda görünür; indirme bitince "Şimdi yeniden başlat" ya da
 * "Çıkışta kur". Yeniden başlatma ana pencereyi kapatarak yapılır: kapanış koruması (closeGuard) bekleyen
 * kaydı diske yazdırır, pencereler kapanınca kurulum başlar ve uygulama yeni sürümle açılır.
 *
 * Yalnızca kurulu (NSIS) sürümde çalışır; taşınabilir EXE kendini güncelleyemez, indirme sayfasını açar.
 */

const RELEASES_URL = 'https://github.com/daghantektepe/Qwencodingv1/releases/latest';
const STARTUP_DELAY_MS = 10_000;

let state = null;

/**
 * deps: { app, autoUpdater, dialog, shell, getMainWindow, env, argv, setTimeout }
 * Testler sahte bağımlılık verir; gerçek uygulamada initUpdater() electron'dan alır.
 */
function createUpdater(deps) {
  const { app, autoUpdater, dialog, shell, getMainWindow } = deps;
  const env = deps.env || process.env;
  const argv = deps.argv || process.argv;
  const schedule = deps.setTimeout || setTimeout;

  const portable = Boolean(env.PORTABLE_EXECUTABLE_DIR);
  const enabled = app.isPackaged && !portable && !argv.includes('--smoke-test');
  let manual = false; // kullanıcı menüden denetlediyse "güncelsiniz"/hata da gösterilir
  let restartAfterClose = false;
  let downloading = false;

  const win = () => {
    const w = getMainWindow();
    return w && !w.isDestroyed() ? w : null;
  };
  const box = (opts) => (win() ? dialog.showMessageBox(win(), opts) : dialog.showMessageBox(opts));

  if (enabled) {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-available', async (info) => {
      if (downloading) return;
      const { response } = await box({
        type: 'info',
        buttons: ['İndir', 'Daha sonra'],
        defaultId: 0,
        cancelId: 1,
        title: 'Güncelleme var',
        message: `OpenScriv ${info.version} hazır.`,
        detail: `Şu anki sürüm: ${app.getVersion()}. İndirme arka planda yapılır; yazmaya devam edebilirsiniz.`,
      });
      if (response !== 0) return;
      downloading = true;
      autoUpdater.downloadUpdate().catch(() => {}); // hata 'error' olayıyla bildirilir
    });

    autoUpdater.on('update-not-available', () => {
      if (!manual) return;
      manual = false;
      box({ type: 'info', buttons: ['Tamam'], title: 'Güncel', message: `En güncel sürümü kullanıyorsunuz (${app.getVersion()}).` });
    });

    autoUpdater.on('download-progress', (p) => {
      win()?.setProgressBar(Math.max(0, Math.min(1, (p.percent || 0) / 100)));
    });

    autoUpdater.on('update-downloaded', async (info) => {
      downloading = false;
      win()?.setProgressBar(-1);
      const { response } = await box({
        type: 'info',
        buttons: ['Şimdi yeniden başlat', 'Çıkışta kur'],
        defaultId: 0,
        cancelId: 1,
        title: 'Güncelleme indirildi',
        message: `OpenScriv ${info.version} kurulmaya hazır.`,
        detail: 'Yeniden başlatmadan önce açık projeniz kaydedilir.',
      });
      if (response !== 0) return; // autoInstallOnAppQuit: bir sonraki çıkışta kurulur
      restartAfterClose = true;
      const w = win();
      if (w) w.close(); // closeGuard kaydı bitirir; pencereler kapanınca onAllWindowsClosed kurar
      else autoUpdater.quitAndInstall(false, true);
    });

    autoUpdater.on('error', (err) => {
      downloading = false;
      win()?.setProgressBar(-1);
      console.error('[updater]', err);
      if (!manual) return;
      manual = false;
      box({ type: 'error', buttons: ['Tamam'], title: 'Güncelleme denetlenemedi', message: 'Güncelleme sunucusuna ulaşılamadı.', detail: String(err?.message || err) });
    });

    schedule(() => autoUpdater.checkForUpdates().catch(() => {}), STARTUP_DELAY_MS);
  }

  return {
    enabled,
    /** Yardım > Güncellemeleri denetle */
    async checkForUpdates() {
      if (!enabled) {
        const { response } = await box({
          type: 'info',
          buttons: ['İndirme sayfasını aç', 'Kapat'],
          defaultId: 0,
          cancelId: 1,
          title: 'Güncelleme',
          message: portable
            ? 'Taşınabilir sürüm kendini güncelleyemez.'
            : 'Güncelleme yalnızca kurulu sürümde denetlenir.',
          detail: 'Son sürümü indirme sayfasından alabilirsiniz.',
        });
        if (response === 0) shell.openExternal(RELEASES_URL);
        return;
      }
      manual = true;
      await autoUpdater.checkForUpdates().catch(() => {});
    },
    /** main.cjs 'window-all-closed': güncelleme için kapanıyorsa kurup yeniden başlatır. */
    onAllWindowsClosed() {
      if (!restartAfterClose) return false;
      autoUpdater.quitAndInstall(false, true);
      return true;
    },
  };
}

function initUpdater(getMainWindow) {
  const { app, dialog, shell } = require('electron');
  const { autoUpdater } = require('electron-updater');
  state = createUpdater({ app, autoUpdater, dialog, shell, getMainWindow });
  return state;
}

module.exports = {
  createUpdater,
  initUpdater,
  checkForUpdates: () => state?.checkForUpdates(),
  onAllWindowsClosed: () => Boolean(state?.onAllWindowsClosed()),
  RELEASES_URL,
};

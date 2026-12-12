/**
 * Sayfa içi başlık çubuğu: uygulama/proje adı, etkin belge ve pencere sürükleme alanı.
 * Küçült/büyüt/kapat düğmelerini işletim sistemi çizer (Windows: titleBarOverlay,
 * macOS: hiddenInset trafik ışıkları); burada ikinci bir düğme seti yoktur (UX-13).
 * Windows gizli başlık çubuğunda yerel menü çubuğunu çizmediği için uygulama menüsü
 * soldaki düğmeyle ya da tek başına Alt tuşuyla açılır.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Feather, Menu } from 'lucide-react';
import '../../styles/titlebar.css';

export interface CustomTitlebarProps {
  projectName?: string;
  activeDocTitle?: string;
  isDirty?: boolean;
  overridePlatform?: 'win32' | 'darwin' | 'linux';
}

export const CustomTitlebar: React.FC<CustomTitlebarProps> = ({
  projectName = 'OpenScriv Projesi',
  activeDocTitle,
  isDirty = false,
  overridePlatform,
}) => {
  const [platform, setPlatform] = useState<string>(overridePlatform || 'win32');

  useEffect(() => {
    if (overridePlatform) {
      setPlatform(overridePlatform);
      return;
    }
    window.electronAPI?.invoke?.('window:get-platform').then((res: any) => {
      if (res?.platform) setPlatform(res.platform);
    }).catch((err: unknown) => console.warn('[titlebar] platform alınamadı:', err));
  }, [overridePlatform]);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const showAppMenu = useCallback(() => {
    const r = menuBtnRef.current?.getBoundingClientRect();
    window.electronAPI?.invoke?.('window:show-app-menu', { x: r?.left ?? 0, y: r?.bottom ?? 0 })
      .catch((err: unknown) => console.warn('[titlebar] menü açılamadı:', err));
  }, []);

  // Tek başına basılıp bırakılan Alt menüyü açar (Windows menü çubuğu davranışı).
  useEffect(() => {
    if (platform !== 'win32') return undefined;
    let armed = false;
    const onDown = (e: KeyboardEvent) => { armed = e.key === 'Alt' && !e.repeat; };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt' && armed) {
        e.preventDefault();
        showAppMenu();
      }
      armed = false;
    };
    const disarm = () => { armed = false; };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('mousedown', disarm);
    window.addEventListener('blur', disarm);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('mousedown', disarm);
      window.removeEventListener('blur', disarm);
    };
  }, [platform, showAppMenu]);

  return (
    <header
      className={`custom-titlebar platform-${platform}`}
      data-testid="custom-titlebar"
    >
      {platform === 'win32' && (
        <button
          ref={menuBtnRef}
          type="button"
          className="titlebar-menu-btn"
          onClick={showAppMenu}
          title="Menü (Alt)"
          aria-label="Uygulama menüsü"
          data-testid="titlebar-menu-btn"
        >
          <Menu size={15} />
        </button>
      )}
      <div className="titlebar-brand" data-testid="titlebar-brand">
        <Feather className="titlebar-icon" />
        <span className="titlebar-title-text">{projectName}</span>
        {isDirty && (
          <span
            className="titlebar-dirty-dot"
            title="Kaydedilmemiş Değişiklikler"
            data-testid="titlebar-dirty-dot"
          />
        )}
      </div>

      <div className="titlebar-drag-region" data-testid="titlebar-drag-region">
        {activeDocTitle && (
          <span className="titlebar-doc-badge" data-testid="titlebar-doc-badge">
            📄 {activeDocTitle}
          </span>
        )}
      </div>
    </header>
  );
};

export default CustomTitlebar;

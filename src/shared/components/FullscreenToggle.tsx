import { useEffect, useState } from 'react';
import { useAppDispatch } from '../../core/store/hooks';
import { showSnackbar } from '../../core/store/slices/uiSlice';
import { useI18n } from '../hooks/useI18n';
import { MaterialSymbol } from './MaterialSymbol';

/**
 * Fullscreen switch (Fullscreen API). State mirrors `document.fullscreenElement`
 * so leaving with Esc or the browser UI keeps the button in sync. Not rendered
 * where the API is unavailable (e.g. iPhone Safari).
 */
export function FullscreenToggle() {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const supported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && document.fullscreenElement !== null,
  );

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  if (!supported) return null;

  const handleToggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      dispatch(showSnackbar(t.controls.fullscreenFailed, 'error'));
    }
  };

  const label = isFullscreen ? t.controls.exitFullscreen : t.controls.enterFullscreen;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className={`m3-icon-btn ${isFullscreen ? 'is-toggled' : ''}`}
    >
      <MaterialSymbol
        key={isFullscreen ? 'exit' : 'enter'}
        name={isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
        size={22}
        className="m3-icon-swap"
      />
    </button>
  );
}

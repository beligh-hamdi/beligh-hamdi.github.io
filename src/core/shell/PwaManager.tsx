import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setPwaDismissed, setPwaInstalled, showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { promptInstall, usePwaInstall } from '../../shared/hooks/usePwaInstall';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';

export function PwaManager() {
  const dispatch = useAppDispatch();
  const { pwaDismissed, pwaInstalled } = useAppSelector((state) => state.ui);
  const { t } = useI18n();
  const { canPrompt } = usePwaInstall();

  useEffect(() => {
    const handleInstalled = () => {
      dispatch(setPwaInstalled(true));
      dispatch(showSnackbar(t.pwa.installedSnackbar, 'download_done'));
    };

    const handleOffline = () => {
      dispatch(showSnackbar(t.pwa.offlineSnackbar, 'cloud_off'));
    };

    const handleOnline = () => {
      dispatch(showSnackbar(t.pwa.onlineSnackbar, 'cloud_done'));
    };

    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [dispatch, t.pwa.installedSnackbar, t.pwa.offlineSnackbar, t.pwa.onlineSnackbar]);

  const handleInstallClick = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      dispatch(setPwaInstalled(true));
    }
  };

  if (!canPrompt || pwaDismissed || pwaInstalled) {
    return null;
  }

  return (
    <aside
      aria-label={t.pwa.installBannerTitle}
      className="mb-6 m3-card-tonal border border-[color-mix(in_srgb,var(--md-sys-color-primary)_30%,var(--md-sys-color-outline-variant))] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 m3-stagger-enter"
    >
      <div className="flex items-center gap-3.5">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
          <MaterialSymbol name="install_mobile" filled size={24} />
        </span>
        <div>
          <p className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
            {t.pwa.installBannerTitle}
          </p>
          <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs sm:text-sm">
            {t.pwa.installBannerDesc}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={() => dispatch(setPwaDismissed(true))}
          className="m3-btn-text !min-h-[44px]"
        >
          {t.pwa.dismissAction}
        </button>
        <button
          type="button"
          onClick={handleInstallClick}
          className="m3-btn-filled !min-h-[44px] !px-5"
        >
          <MaterialSymbol name="download" size={18} />
          <span>{t.pwa.installAction}</span>
        </button>
      </div>
    </aside>
  );
}

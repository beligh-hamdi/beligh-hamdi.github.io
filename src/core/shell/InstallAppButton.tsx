import { useAppDispatch } from '../store/hooks';
import { setPwaInstalled, showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { promptInstall, usePwaInstall } from '../../shared/hooks/usePwaInstall';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';

/**
 * Persistent "Install app" control for the header. Always reachable even after
 * the install banner was dismissed. Hidden when the app is already installed or
 * the browser offers no install path.
 */
export function InstallAppButton() {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { canPrompt, needsManualInstall } = usePwaInstall();

  if (!canPrompt && !needsManualInstall) return null;

  const handleClick = async () => {
    if (needsManualInstall) {
      dispatch(showSnackbar(t.pwa.iosInstallHint, 'ios_share'));
      return;
    }
    const outcome = await promptInstall();
    if (outcome === 'accepted') dispatch(setPwaInstalled(true));
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={t.pwa.installButton}
      title={t.pwa.installButton}
      className="m3-icon-btn"
    >
      <MaterialSymbol name="install_mobile" size={22} />
    </button>
  );
}

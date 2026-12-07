import { useState } from 'react';
import { useI18n } from '../../shared/hooks/useI18n';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { forceRefresh } from '../pwa/forceRefresh';

/** Header button that reloads the latest deployed version (clears the app cache, keeps downloaded models). */
export function RefreshAppButton() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const label = t.controls.refreshApp;

  return (
    <button
      type="button"
      onClick={() => {
        setBusy(true);
        void forceRefresh();
      }}
      disabled={busy}
      aria-label={label}
      title={label}
      className="m3-icon-btn disabled:opacity-60"
    >
      <MaterialSymbol name="refresh" size={22} className={busy ? 'motion-safe:animate-spin' : ''} />
    </button>
  );
}

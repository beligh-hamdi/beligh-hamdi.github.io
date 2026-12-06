import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { dismissSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';

const SNACKBAR_TIMEOUT_MS = 6000;

/**
 * M3 snackbar with accessible behavior:
 * - The `role="status"` live region is always mounted so messages are reliably
 *   announced (WCAG 4.1.3 Status Messages).
 * - Auto-dismiss pauses while hovered or focused (WCAG 2.2.1 Timing Adjustable).
 * - 48px dismiss target (WCAG 2.5.8 / M3 touch target).
 */
export function SnackbarHost() {
  const dispatch = useAppDispatch();
  const snackbar = useAppSelector((state) => state.ui.snackbar);
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!snackbar || paused) return;
    const timer = window.setTimeout(() => {
      dispatch(dismissSnackbar());
    }, SNACKBAR_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [snackbar, paused, dispatch]);

  useEffect(() => {
    if (!snackbar) setPaused(false);
  }, [snackbar]);

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {snackbar?.message ?? ''}
      </div>
    <div className="fixed bottom-24 lg:bottom-7 right-4 sm:right-7 z-50 max-w-sm">
      {snackbar && (
        <div
          key={snackbar.id}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="m3-snackbar flex items-center gap-3 pl-4 pr-1.5 py-1.5"
        >
          {snackbar.icon && (
            <MaterialSymbol
              name={snackbar.icon}
              filled
              size={20}
              className="shrink-0 text-[var(--md-sys-color-inverse-primary)]"
            />
          )}
          <span aria-hidden="true" className="m3-body-medium font-medium py-2">
            {snackbar.message}
          </span>
          <button
            type="button"
            onClick={() => dispatch(dismissSnackbar())}
            aria-label={t.controls.dismissNotification}
            className="ml-1 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,var(--md-sys-color-inverse-on-surface)_12%,transparent)] focus-visible:!outline-[var(--md-sys-color-inverse-primary)] cursor-pointer"
          >
            <MaterialSymbol name="close" size={20} />
          </button>
        </div>
      )}
    </div>
    </>
  );
}

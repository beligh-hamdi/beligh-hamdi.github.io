import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { dismissSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../hooks/useI18n';
import { MaterialSymbol } from './MaterialSymbol';

export function SnackbarHost() {
  const dispatch = useAppDispatch();
  const snackbar = useAppSelector((state) => state.ui.snackbar);
  const { t } = useI18n();

  useEffect(() => {
    if (!snackbar) return;
    const timer = window.setTimeout(() => {
      dispatch(dismissSnackbar());
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [snackbar, dispatch]);

  if (!snackbar) return null;

  return (
    <div
      key={snackbar.id}
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-7 right-4 sm:right-7 z-50 max-w-sm"
    >
      <div className="m3-snackbar flex items-center gap-3 px-4 py-3.5">
        {snackbar.icon && (
          <MaterialSymbol
            name={snackbar.icon}
            filled
            size={20}
            className="shrink-0 text-[var(--md-sys-color-inverse-primary)]"
          />
        )}
        <span className="m3-body-medium font-medium">{snackbar.message}</span>
        <button
          type="button"
          onClick={() => dispatch(dismissSnackbar())}
          aria-label={t.controls.dismissNotification}
          className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
        >
          <MaterialSymbol name="close" size={18} />
        </button>
      </div>
    </div>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';

interface SnackbarState {
  id: number;
  message: string;
  icon?: string;
}

interface SnackbarContextValue {
  showSnackbar: (message: string, icon?: string) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    setSnackbar(null);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showSnackbar = useCallback((message: string, icon = 'check_circle') => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setSnackbar({ id: Date.now(), message, icon });
    timerRef.current = window.setTimeout(() => {
      setSnackbar(null);
      timerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <SnackbarContext.Provider value={{ showSnackbar }}>
      {children}
      {snackbar && (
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
              onClick={dismiss}
              aria-label="Dismiss notification"
              className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
            >
              <MaterialSymbol name="close" size={18} />
            </button>
          </div>
        </div>
      )}
    </SnackbarContext.Provider>
  );
}

export function useSnackbar() {
  const ctx = useContext(SnackbarContext);
  if (!ctx) {
    throw new Error('useSnackbar must be used inside SnackbarProvider');
  }
  return ctx;
}

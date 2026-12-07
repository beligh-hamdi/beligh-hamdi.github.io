import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store/hooks';
import { showSnackbar } from '../../core/store/slices/uiSlice';
import { useI18n } from '../../shared/hooks/useI18n';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { StorageDetails } from './StorageDetails';
import {
  APP_ONLY_STORAGE_BYTES,
  countLoadedModels,
  hasStoredModels,
  removeAllModels,
  storageUsed,
  unloadAllModels,
} from './manageModels';

/** Tools page card: unload every loaded model, or delete every downloaded one (after a confirmation). */
export function ModelManager() {
  const dispatch = useAppDispatch();
  const { t, format, language } = useI18n();
  const m = t.tools.models;
  const loaded = useAppSelector(countLoadedModels);
  const [usage, setUsage] = useState<number | null>(null);
  /** Whether any model cache holds files (read from cache keys only); null until known or without Cache Storage. */
  const [modelsStored, setModelsStored] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<'unload' | 'delete' | null>(null);
  const [confirming, setConfirming] = useState(false);
  /** The models were deleted, but the browser still counts their space (it frees it later, often at restart). */
  const [releasePending, setReleasePending] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  /** Bumped after an unload or a delete, so the storage details are read again. */
  const [detailsVersion, setDetailsVersion] = useState(0);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  const size = useCallback(
    (bytes: number) =>
      bytes >= 1e9
        ? new Intl.NumberFormat(language, { style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 }).format(bytes / 1e9)
        : bytes >= 1e6
          ? new Intl.NumberFormat(language, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 0 }).format(bytes / 1e6)
          : new Intl.NumberFormat(language, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }).format(bytes / 1e3),
    [language],
  );

  const refreshUsage = useCallback(async () => {
    const [bytes, stored] = await Promise.all([storageUsed(), hasStoredModels()]);
    setUsage(bytes);
    setModelsStored(stored);
    return bytes;
  }, []);

  useEffect(() => {
    void refreshUsage();
  }, [refreshUsage]);

  useEffect(() => {
    if (confirming) confirmButtonRef.current?.focus();
  }, [confirming]);

  const unload = async () => {
    setBusy('unload');
    try {
      await unloadAllModels();
      dispatch(showSnackbar(m.unloaded, 'memory'));
    } finally {
      setDetailsVersion((value) => value + 1);
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy('delete');
    try {
      const before = usage ?? (await storageUsed());
      await removeAllModels();
      const after = await refreshUsage();
      const freed = before !== null && after !== null ? before - after : 0;
      const pending = after !== null && after > APP_ONLY_STORAGE_BYTES;
      setReleasePending(pending);
      const message = pending ? m.deletedPending : freed > 1e6 ? format(m.deletedFreed, { size: size(freed) }) : m.deleted;
      dispatch(showSnackbar(message, 'delete_forever'));
    } finally {
      setDetailsVersion((value) => value + 1);
      setBusy(null);
      setConfirming(false);
      deleteButtonRef.current?.focus();
    }
  };

  const loadedText =
    loaded === 0 ? m.loadedNone : format(loaded === 1 ? m.loadedOne : m.loadedMany, { count: loaded });

  return (
    <section
      aria-labelledby="model-manager-title"
      className="m3-stagger-enter m3-card flex flex-col gap-5 p-6 sm:p-8"
    >
      <div className="flex items-start gap-4">
        <span className="m3-medallion m3-medallion-clover !h-14 !w-14 shrink-0 bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
          <MaterialSymbol name="deployed_code" filled size={28} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="model-manager-title" className="m3-title-large text-[var(--md-sys-color-on-surface)]">
            {m.title}
          </h2>
          <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{m.description}</p>
        </div>
      </div>

      <ul className="flex flex-col gap-2 m3-body-medium text-[var(--md-sys-color-on-surface)]">
        <li className="flex items-center gap-2" aria-live="polite">
          <MaterialSymbol name="memory" size={20} className="text-[var(--md-sys-color-primary)]" />
          <span>{loadedText}</span>
        </li>
        {usage !== null && (
          <li className="flex items-center gap-2">
            <MaterialSymbol name="storage" size={20} className="text-[var(--md-sys-color-primary)]" />
            <span>{format(m.storage, { size: size(usage) })}</span>
          </li>
        )}
        {usage !== null && modelsStored === false && usage <= APP_ONLY_STORAGE_BYTES && (
          <li className="flex items-start gap-2 text-[var(--md-sys-color-on-surface-variant)]">
            <MaterialSymbol name="info" size={20} className="shrink-0 text-[var(--md-sys-color-primary)]" />
            <span>{m.storageAppOnly}</span>
          </li>
        )}
        {(releasePending || modelsStored === false) && usage !== null && usage > APP_ONLY_STORAGE_BYTES && (
          <li className="flex items-center gap-2 text-[var(--md-sys-color-on-surface-variant)]">
            <MaterialSymbol name="restart_alt" size={20} className="text-[var(--md-sys-color-primary)]" />
            <span>{m.storagePending}</span>
          </li>
        )}
      </ul>

      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby="model-manager-confirm"
          aria-busy={busy !== null}
          className="flex flex-col gap-3 rounded-[var(--m3-shape-lg,16px)] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)]"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && busy === null) {
              setConfirming(false);
              deleteButtonRef.current?.focus();
            }
          }}
        >
          <p id="model-manager-confirm" className="m3-body-medium">
            {m.confirm}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={confirmButtonRef}
              type="button"
              disabled={busy !== null}
              onClick={() => void remove()}
              className="m3-btn-filled !min-h-[48px] !bg-[var(--md-sys-color-error)] !text-[var(--md-sys-color-on-error)]"
            >
              <MaterialSymbol name="delete_forever" size={18} className={busy === 'delete' ? 'motion-safe:animate-pulse' : ''} />
              <span>{m.confirmDelete}</span>
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setConfirming(false);
                deleteButtonRef.current?.focus();
              }}
              className="m3-btn-text !min-h-[48px]"
            >
              <span>{m.cancel}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={loaded === 0 || busy !== null}
            onClick={() => void unload()}
            className="m3-btn-tonal !min-h-[48px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MaterialSymbol name="power_settings_new" size={18} />
            <span>{m.unloadAll}</span>
          </button>
          <button
            ref={deleteButtonRef}
            type="button"
            disabled={busy !== null}
            onClick={() => setConfirming(true)}
            className="m3-btn-outlined !min-h-[48px] !text-[var(--md-sys-color-error)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MaterialSymbol name="delete_forever" size={18} />
            <span>{m.deleteAll}</span>
          </button>
          <button
            type="button"
            aria-expanded={showDetails}
            aria-controls="model-storage-details"
            onClick={() => {
              if (!showDetails) setDetailsVersion((value) => value + 1);
              setShowDetails((value) => !value);
            }}
            className="m3-btn-text !min-h-[48px]"
          >
            <MaterialSymbol name={showDetails ? 'expand_less' : 'info'} size={18} />
            <span>{showDetails ? m.hideDetails : m.showDetails}</span>
          </button>
        </div>
      )}

      {showDetails && <StorageDetails id="model-storage-details" version={detailsVersion} formatSize={size} />}
    </section>
  );
}

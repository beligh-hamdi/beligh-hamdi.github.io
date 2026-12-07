import { useEffect, useState } from 'react';
import { shallowEqual } from 'react-redux';
import { useAppSelector } from '../../core/store/hooks';
import { useI18n } from '../../shared/hooks/useI18n';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { LAYA } from '../../data/tools/laya';
import { activeModels, describeStoredModels, type StoredModel } from './manageModels';

/**
 * Where each model is stored and what it is: its cache, size, source and whether it is loaded.
 * Read again whenever `version` changes (after an unload or a delete).
 */
export function StorageDetails({ id, version, formatSize }: { id: string; version: number; formatSize: (bytes: number) => string }) {
  const { t, format } = useI18n();
  const m = t.tools.models;
  const d = m.details;
  const active = useAppSelector(activeModels, shallowEqual);
  const [models, setModels] = useState<StoredModel[] | null>(null);
  const supported = typeof caches !== 'undefined';

  useEffect(() => {
    let current = true;
    void describeStoredModels().then((list) => {
      if (current) setModels(list);
    });
    return () => {
      current = false;
    };
  }, [version]);

  const title = (model: StoredModel) =>
    ({
      assistant: t.tools.items.assistant.title,
      embedding: t.tools.items.semanticSearch.title,
      laya: t.tools.items.judge.title,
      runtime: d.runtime,
    })[model.kind];

  const name = (model: StoredModel): string | null => {
    switch (model.kind) {
      case 'assistant':
        return model.modelId ? (t.assistant.models as Record<string, { name: string }>)[model.modelId]?.name ?? model.modelId : null;
      case 'embedding': {
        const label = model.modelId ? (t.semantic.models as Record<string, { name: string }>)[model.modelId]?.name : null;
        return label ? format(d.embeddingName, { name: label }) : model.modelId;
      }
      case 'laya':
        return model.stored ? (model.modelId ?? LAYA.modelId) : null;
      default:
        return d.runtimeName;
    }
  };

  const loaded = (model: StoredModel) => model.kind !== 'runtime' && active[model.kind];

  const chip = (icon: string, text: string, tone: 'primary' | 'neutral') => (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 m3-label-medium ${
        tone === 'primary'
          ? 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
          : 'bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]'
      }`}
    >
      <MaterialSymbol name={icon} size={16} />
      {text}
    </span>
  );

  return (
    <div
      id={id}
      role="region"
      aria-label={d.title}
      className="flex flex-col gap-4 rounded-[var(--m3-shape-lg,16px)] bg-[var(--md-sys-color-surface-container)] p-4"
    >
      <p className="flex items-start gap-2 m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">
        <MaterialSymbol name="folder_open" size={20} className="shrink-0 text-[var(--md-sys-color-primary)]" />
        <span>{supported ? format(d.where, { origin: window.location.origin }) : d.unavailable}</span>
      </p>

      <ul className="flex flex-col gap-3">
        {(models ?? []).map((model) => (
          <li key={model.kind} className="flex flex-col gap-1.5 border-t border-[var(--md-sys-color-outline-variant)] pt-3">
            <span className="m3-title-small text-[var(--md-sys-color-on-surface)]">{title(model)}</span>
            {name(model) && <span className="m3-body-medium text-[var(--md-sys-color-on-surface)]">{name(model)}</span>}
            <span className="flex flex-wrap gap-1.5">
              {model.stored
                ? chip('download_done', model.size ? format(d.stored, { size: formatSize(model.size) }) : d.storedNoSize, 'primary')
                : chip('cloud_off', d.notStored, 'neutral')}
              {loaded(model) && chip('memory', d.loaded, 'primary')}
            </span>
            {model.stored && (
              <code className="break-all font-mono text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {format(d.cache, { name: model.cacheName, count: model.entries })}
              </code>
            )}
            {model.sourceUrl && (
              <a
                href={model.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 self-start [overflow-wrap:anywhere] m3-body-small text-[var(--md-sys-color-primary)] underline underline-offset-2"
              >
                <span>
                  {d.source} {model.sourceUrl.replace(/^https:\/\//, '')}
                </span>
                <span className="sr-only"> {t.a11y.opensInNewTab}</span>
                <MaterialSymbol name="open_in_new" size={16} />
              </a>
            )}
          </li>
        ))}
        <li className="flex flex-col gap-1.5 border-t border-[var(--md-sys-color-outline-variant)] pt-3">
          <span className="m3-title-small text-[var(--md-sys-color-on-surface)]">{t.tools.items.medgemma.title}</span>
          <span className="flex flex-wrap gap-1.5">
            {chip('cloud_off', d.notStored, 'neutral')}
            {active.medgemma && chip('memory', d.loaded, 'primary')}
          </span>
          <span className="m3-body-small text-[var(--md-sys-color-on-surface-variant)]">{d.medgemma}</span>
        </li>
      </ul>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../core/store/hooks';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { AssistantChat, isChatVisible } from '../features/agent/AssistantChat';
import { startAssistant, unloadAssistant } from '../features/agent/controller';
import { ArchShape, CloverShape, CookieShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';

/** The site assistant on its own page. It shares its model and conversation with the floating drawer. */
export function AssistantPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  useDocumentTitle(t.assistant.title);
  const { status, messages, modelCached } = useAppSelector((state) => state.agent);
  const [showStats, setShowStats] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const surfaceRef = useRef<HTMLElement>(null);
  const a = t.assistant;
  const unsupported = status === 'unsupported';

  // The model is already downloaded: start it without asking, once per visit of the page.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || status !== 'idle' || !modelCached) return;
    autoStarted.current = true;
    void startAssistant();
  }, [status, modelCached]);

  // Leaving the page frees the memory the model uses; the downloaded file stays for next time.
  useEffect(
    () => () => {
      autoStarted.current = false; // StrictMode remounts the page: let it start again after this unload
      void unloadAssistant();
    },
    [],
  );

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-secondary-container)_65%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-primary-container)_60%,transparent)]" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-16 -top-20 h-72 w-72 text-[var(--md-sys-color-secondary-container)] opacity-80" />
        <ArchShape className="m3-float pointer-events-none absolute -bottom-14 left-[10%] h-44 w-44 text-[var(--md-sys-color-tertiary-container)] opacity-60 [animation-delay:-3s]" />
        <CloverShape className="m3-float pointer-events-none absolute right-[22%] -bottom-10 hidden h-32 w-32 text-[var(--md-sys-color-primary-container)] opacity-70 sm:block" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[10%] top-8 hidden h-16 w-16 text-[var(--md-sys-color-tertiary-container)] opacity-90 sm:block" />
        <div className="relative z-10 flex max-w-3xl flex-col gap-4">
          <Link to="/tools" className="m3-btn-text w-fit !px-0">
            <MaterialSymbol name="arrow_back" size={18} />
            <span>{t.semantic.backToTools}</span>
          </Link>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-secondary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-secondary)]">
            <MaterialSymbol name="smart_toy" filled size={16} className="m3-icon-bounce" />
            <span>{a.pageBadge}</span>
          </span>
          <h1 className="m3-display-large flex items-center gap-3 text-[var(--md-sys-color-on-surface)]">
            <MaterialSymbol name="forum" filled size={44} className="shrink-0 text-[var(--md-sys-color-primary)]" />
            <span>{a.title}</span>
          </h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{a.pageSubtitle}</p>
        </div>
      </section>

      {unsupported ? (
        <p role="status" className="m3-card-tonal p-5 m3-body-large">
          {a.unsupported}
        </p>
      ) : status === 'checking' ? null : (
        <section ref={surfaceRef} tabIndex={-1} aria-label={a.title} className="m3-card flex flex-col gap-3 p-4 outline-none sm:p-6">
          {isChatVisible(status, messages.length) && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowStats((value) => !value)}
                aria-pressed={showStats}
                aria-controls="assistant-stats"
                aria-label={a.stats.toggle}
                title={a.stats.toggle}
                className={`m3-icon-btn ${showStats ? 'is-toggled' : ''}`}
              >
                <MaterialSymbol name="speed" filled={showStats} size={22} />
              </button>
            </div>
          )}
          <AssistantChat
            pathname="/tools/assistant"
            navigate={navigate}
            active
            layout="page"
            showStats={showStats}
            inputRef={inputRef}
            onChooserCancel={() => surfaceRef.current?.focus()}
          />
        </section>
      )}
    </div>
  );
}

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../core/store/hooks';
import { setAssistantOpen } from '../../core/store/slices/agentSlice';
import { initAssistant, startAssistant } from './controller';
import { ASSISTANT_PAGE_PATH } from '../../data/tools/assistant';
import { useI18n } from '../../shared/hooks/useI18n';
import { AssistantChat, isChatVisible } from './AssistantChat';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';

/** Floating on-device Q&A assistant (Gemma 4 through LiteRT-LM). See docs/assistant.md. */
export function Assistant() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useI18n();
  const { open, status, messages, modelCached } = useAppSelector((s) => s.agent);
  const [showStats, setShowStats] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);
  // GitHub Pages serves /tools/assistant/ with a trailing slash; both forms are the full page.
  const onFullPage = pathname.replace(/\/+$/, '') === ASSISTANT_PAGE_PATH;

  useEffect(() => {
    void initAssistant();
  }, []);

  // The full-page assistant replaces the drawer: close it when that page opens.
  useEffect(() => {
    if (onFullPage) dispatch(setAssistantOpen(false));
  }, [onFullPage, dispatch]);

  // The model is already downloaded: opening the drawer starts it without asking.
  useEffect(() => {
    if (open && !onFullPage && status === 'idle' && modelCached) void startAssistant();
  }, [open, onFullPage, status, modelCached]);

  const chatVisible = isChatVisible(status, messages.length);

  useEffect(() => {
    if (open) {
      (chatVisible ? inputRef.current : panelRef.current)?.focus();
    } else if (wasOpen.current) {
      fabRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open, chatVisible]);

  if (status === 'checking' || status === 'unsupported' || onFullPage) return null;

  const close = () => dispatch(setAssistantOpen(false));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close();
  };
  const s = t.assistant.stats;

  return (
    <>
      {/* Icon-only switch: opens the assistant, and closes it again (the icon turns into a close mark). */}
      <button
        ref={fabRef}
        type="button"
        onClick={() => dispatch(setAssistantOpen(!open))}
        aria-haspopup="dialog"
        aria-controls="assistant-panel"
        aria-expanded={open}
        aria-label={t.assistant.fabLabel}
        title={t.assistant.fabLabel}
        className={`m3-assistant-fab fixed right-4 bottom-24 lg:right-8 lg:bottom-8 z-50 shadow-lg ${open ? 'is-open' : ''}`}
      >
        <MaterialSymbol key={open ? 'close' : 'bot'} name={open ? 'close' : 'smart_toy'} filled={!open} size={26} className="m3-icon-swap" />
      </button>

      {open && (
        <div
          id="assistant-panel"
          ref={panelRef}
          role="dialog"
          aria-label={t.assistant.title}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          className="m3-card m3-assistant-panel-in fixed z-50 inset-x-3 bottom-[10.5rem] lg:inset-x-auto lg:right-8 lg:bottom-[6.5rem] lg:w-[420px] max-h-[min(75vh,calc(100dvh-13rem))] flex flex-col gap-3 p-4 shadow-2xl outline-none"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="m3-title-medium text-[var(--md-sys-color-on-surface)]">{t.assistant.title}</h2>
              <p className="m3-body-medium text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {t.assistant.subtitle}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              {chatVisible && (
                <button
                  type="button"
                  onClick={() => setShowStats((value) => !value)}
                  aria-pressed={showStats}
                  aria-controls="assistant-stats"
                  aria-label={s.toggle}
                  title={s.toggle}
                  className={`m3-icon-btn ${showStats ? 'is-toggled' : ''}`}
                >
                  <MaterialSymbol name="speed" filled={showStats} size={22} />
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate(ASSISTANT_PAGE_PATH)}
                className="m3-icon-btn"
                aria-label={t.assistant.openFullPage}
                title={t.assistant.openFullPage}
              >
                <MaterialSymbol name="open_in_full" size={22} />
              </button>
              <button type="button" onClick={close} className="m3-icon-btn" aria-label={t.assistant.close}>
                <MaterialSymbol name="close" size={22} />
              </button>
            </div>
          </div>

          <AssistantChat
            pathname={pathname}
            navigate={navigate}
            active={open}
            layout="panel"
            showStats={showStats}
            inputRef={inputRef}
            onChooserCancel={() => panelRef.current?.focus()}
          />
        </div>
      )}
    </>
  );
}

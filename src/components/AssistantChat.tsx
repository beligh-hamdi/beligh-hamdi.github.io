import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearChat, setAssistantDraft } from '../store/slices/agentSlice';
import {
  askAssistant,
  removeAssistantModel,
  retryAssistant,
  startAssistant,
  stopAssistant,
} from '../agent/controller';
import { getPageContext } from '../agent/prompt';
import { readDeviceInfo, type DeviceInfo } from '../agent/deviceInfo';
import { ASSISTANT_MODEL, ASSISTANT_MODELS, DEFAULT_ASSISTANT_MODEL } from '../data/assistant';
import { useI18n } from '../hooks/useI18n';
import { isFileUrl } from '../lib/links';
import { MaterialSymbol } from './MaterialSymbol';
import { RichText } from './RichText';

/** True when the conversation (not a setup step) is on screen. */
export const isChatVisible = (status: string, messageCount: number) =>
  status === 'ready' || status === 'generating' || (status === 'error' && messageCount > 0);

interface AssistantChatProps {
  /** Path of the page the question is asked from (it decides which content is preferred). */
  pathname: string;
  navigate: (to: string) => void;
  /** False while the surface is hidden (a closed drawer), so timers and polling stop. */
  active: boolean;
  layout: 'panel' | 'page';
  showStats: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Called after the model choice is cancelled, so the host can move focus back. */
  onChooserCancel: () => void;
}

/** Download, model choice, chat and performance panel of the on-device assistant. Used by the drawer and the full page. */
export function AssistantChat({ pathname, navigate, active, layout, showStats, inputRef, onChooserCancel }: AssistantChatProps) {
  const dispatch = useAppDispatch();
  const { t, format, language } = useI18n();
  const { status, progress, modelCached, modelSize, messages, error, draft } = useAppSelector((s) => s.agent);
  const setDraft = (value: string) => dispatch(setAssistantDraft(value));
  const [choosing, setChoosing] = useState(false);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(ASSISTANT_MODEL.choiceTimeoutSeconds);
  const logRef = useRef<HTMLDivElement>(null);
  const chooserRef = useRef<HTMLDivElement>(null);

  // The model choice counts down; when it reaches zero the default model starts.
  useEffect(() => {
    if (!choosing) return;
    if (secondsLeft <= 0) {
      setChoosing(false);
      void startAssistant(DEFAULT_ASSISTANT_MODEL.id);
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [choosing, secondsLeft]);

  useEffect(() => {
    if (!active || status !== 'idle') setChoosing(false);
  }, [active, status]);

  // While the performance panel is open, refresh the hardware and memory numbers every 2 seconds.
  useEffect(() => {
    if (!active || !showStats) return;
    let cancelled = false;
    const refresh = () =>
      void readDeviceInfo().then((info) => {
        if (!cancelled) setDevice(info);
      });
    refresh();
    const timer = window.setInterval(refresh, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, showStats]);

  // Keep keyboard focus inside the surface when the model chooser opens.
  useEffect(() => {
    if (choosing) chooserRef.current?.focus();
  }, [choosing]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  const chatVisible = isChatVisible(status, messages.length);

  const beginDownload = () => {
    if (modelCached) {
      void startAssistant();
      return;
    }
    setSecondsLeft(ASSISTANT_MODEL.choiceTimeoutSeconds);
    setChoosing(true);
  };
  const chooseModel = (id: string) => {
    setChoosing(false);
    void startAssistant(id);
  };
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const question = draft.trim();
    if (!question || status !== 'ready') return;
    setDraft('');
    void askAssistant(question, pathname, navigate);
  };
  const ask = (question: string) => void askAssistant(question, pathname, navigate);

  const size = modelSize
    ? new Intl.NumberFormat(language, { style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 }).format(modelSize / 1e9)
    : t.assistant.sizeUnknown;
  const percent = progress?.total ? Math.min(100, Math.round((progress.loaded / progress.total) * 100)) : null;
  const pageKind = getPageContext(pathname).kind;
  const number = (value: number, digits = 1) =>
    new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value);
  const bytes = (value: number) =>
    value >= 1e9
      ? new Intl.NumberFormat(language, { style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 }).format(value / 1e9)
      : new Intl.NumberFormat(language, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 0 }).format(value / 1e6);
  const lastStats = [...messages].reverse().find((message) => message.stats)?.stats;
  const s = t.assistant.stats;
  const unknown = s.unknown;
  const suggestions = t.assistant.suggestions[pageKind];

  return (
    <>
          {status === 'idle' && !choosing && (
            <div className="flex flex-col gap-3 py-2">
              <h3 className="m3-title-small text-[var(--md-sys-color-on-surface)]">{t.assistant.enableTitle}</h3>
              <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                {modelCached ? t.assistant.enableBodyCached : format(t.assistant.enableBody, { size })}
              </p>
              <button type="button" onClick={beginDownload} className="m3-btn-filled self-start">
                <MaterialSymbol name={modelCached ? 'play_arrow' : 'download'} size={18} />
                <span>{modelCached ? t.assistant.startAction : t.assistant.enableAction}</span>
              </button>
            </div>
          )}

          {status === 'idle' && choosing && (
            <div
              ref={chooserRef}
              tabIndex={-1}
              role="group"
              aria-labelledby="assistant-choose-title"
              className="flex flex-col gap-3 py-2 outline-none"
            >
              <h3 id="assistant-choose-title" className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                {t.assistant.chooseTitle}
              </h3>
              <p className="sr-only">{format(t.assistant.chooseBody, { seconds: ASSISTANT_MODEL.choiceTimeoutSeconds })}</p>
              <div className="flex flex-col gap-2">
                {ASSISTANT_MODELS.map((model) => {
                  const label = t.assistant.models[model.id as keyof typeof t.assistant.models];
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => chooseModel(model.id)}
                      className="m3-card-tonal flex flex-col items-start gap-0.5 p-3 text-left"
                    >
                      <span className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                        {format(t.assistant.useModel, { name: label.name })}
                        {model.default && (
                          <span className="ml-2 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-2 py-0.5 text-xs text-[var(--md-sys-color-on-tertiary-container)]">
                            {t.assistant.recommended}
                          </span>
                        )}
                      </span>
                      <span className="m3-body-medium text-xs text-[var(--md-sys-color-on-surface-variant)]">
                        {label.description}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p aria-hidden="true" className="m3-body-medium text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {format(t.assistant.chooseCountdown, { seconds: secondsLeft })}
              </p>
              <button
                type="button"
                onClick={() => {
                  setChoosing(false);
                  onChooserCancel();
                }}
                className="m3-btn-text self-start"
              >
                {t.assistant.cancel}
              </button>
            </div>
          )}

          {status === 'downloading' && (
            <div className="flex flex-col gap-3 py-2">
              <p className="m3-body-medium text-[var(--md-sys-color-on-surface)]" role="status">
                {percent === null ? t.assistant.downloadingUnknown : format(t.assistant.downloading, { percent })}
              </p>
              <div
                role="progressbar"
                aria-label={t.assistant.downloadingUnknown}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent ?? undefined}
                className="h-2 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-highest)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--md-sys-color-primary)]"
                  style={{ width: `${percent ?? 8}%` }}
                />
              </div>
              <button type="button" onClick={stopAssistant} className="m3-btn-text self-start">
                {t.assistant.cancel}
              </button>
            </div>
          )}

          {status === 'loading' && (
            <p className="m3-body-medium py-4 text-[var(--md-sys-color-on-surface)]" role="status">
              {t.assistant.loading}
            </p>
          )}

          {status === 'error' && error && (
            <div role="alert" className="flex flex-col gap-2 rounded-[16px] bg-[var(--md-sys-color-error-container)] p-3 text-[var(--md-sys-color-on-error-container)]">
              <p className="m3-body-medium">{t.assistant.errors[error]}</p>
              <button type="button" onClick={() => void retryAssistant()} className="m3-btn-text self-start">
                {t.assistant.retry}
              </button>
            </div>
          )}

          {chatVisible && (
            <>
              <div
                ref={logRef}
                role="log"
                aria-label={t.assistant.conversation}
                aria-live="polite"
                aria-busy={status === 'generating'}
                className={`flex flex-1 flex-col gap-3 overflow-y-auto pr-1 ${layout === 'page' ? 'min-h-[280px] max-h-[60vh]' : 'min-h-[120px]'}`}
              >
                {messages.length === 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                      {t.assistant.suggestionsLabel}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((question) => (
                        <button key={question} type="button" className="m3-chip" onClick={() => ask(question)}>
                          <span>{question}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((message, index) => {
                  const isUser = message.role === 'user';
                  const pending = !isUser && !message.text && status === 'generating' && index === messages.length - 1;
                  return (
                    <div key={message.id} className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                      <span className="sr-only">{isUser ? t.assistant.you : t.assistant.assistantName}</span>
                      <div
                        className={`m3-body-medium max-w-[88%] break-words rounded-[20px] px-4 py-2.5 ${
                          isUser
                            ? 'whitespace-pre-wrap rounded-br-md bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                            : 'rounded-bl-md bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                        }`}
                      >
                        {isUser || !message.text ? (
                          <p className="whitespace-pre-wrap">{pending ? t.assistant.thinking : message.text}</p>
                        ) : (
                          <RichText text={message.text} />
                        )}
                      </div>
                      {!isUser && message.stats && (
                        <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                          {format(s.summary, {
                            speed: number(message.stats.decodeTokensPerSecond),
                            count: message.stats.decodeTokens,
                            seconds: number(message.stats.firstTokenSeconds),
                          })}
                        </p>
                      )}
                      {!isUser && message.text && message.sources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                            {t.assistant.sources}
                          </span>
                          {message.sources.map((source) => (
                            isFileUrl(source.url) ? (
                              <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="m3-chip !min-h-[32px] text-xs">
                                <span>{source.title}</span>
                                <span className="sr-only">{t.a11y.opensInNewTab}</span>
                              </a>
                            ) : (
                              <Link key={source.url} to={source.url} className="m3-chip !min-h-[32px] text-xs">
                                <span>{source.title}</span>
                              </Link>
                            )
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {showStats && (
                <section
                  id="assistant-stats"
                  aria-label={s.title}
                  className="m3-card-tonal flex flex-col gap-2 p-3 text-xs text-[var(--md-sys-color-on-surface)]"
                >
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.decode}</dt>
                    <dd>{lastStats ? format(s.tokPerSec, { value: number(lastStats.decodeTokensPerSecond) }) : s.none}</dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.prefill}</dt>
                    <dd>{lastStats ? format(s.tokPerSec, { value: number(lastStats.prefillTokensPerSecond) }) : unknown}</dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.firstToken}</dt>
                    <dd>{lastStats ? format(s.seconds, { value: number(lastStats.firstTokenSeconds) }) : unknown}</dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.gpu}</dt>
                    <dd>{device?.gpu ?? unknown}</dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.cpu}</dt>
                    <dd>{device?.cores ? format(s.cpuValue, { count: device.cores }) : unknown}</dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.memory}</dt>
                    <dd>
                      {device?.pageMemoryBytes
                        ? `${s.pageMemory}: ${bytes(device.pageMemoryBytes)}`
                        : device?.jsHeapBytes
                          ? `${s.heap}: ${bytes(device.jsHeapBytes)}`
                          : unknown}
                      {device?.deviceMemoryGb ? ` · ${s.deviceMemory}: ${device.deviceMemoryGb} GB` : ''}
                    </dd>
                    <dt className="text-[var(--md-sys-color-on-surface-variant)]">{s.modelFile}</dt>
                    <dd>{modelSize ? bytes(modelSize) : unknown}</dd>
                  </dl>
                  <p className="text-[var(--md-sys-color-on-surface-variant)]">{s.note}</p>
                </section>
              )}

              <form onSubmit={submit} className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">
                  {t.assistant.inputLabel}
                </label>
                <input
                  id="assistant-input"
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.assistant.inputPlaceholder}
                  autoComplete="off"
                  disabled={status === 'error'}
                  className="m3-input flex-1"
                />
                {status === 'generating' ? (
                  <button type="button" onClick={stopAssistant} className="m3-btn-tonal !min-h-[48px]">
                    <MaterialSymbol name="stop" filled size={18} />
                    <span>{t.assistant.stop}</span>
                  </button>
                ) : (
                  <button type="submit" disabled={!draft.trim() || status !== 'ready'} className="m3-btn-filled !min-h-[48px]">
                    <MaterialSymbol name="send" filled size={18} />
                    <span>{t.assistant.send}</span>
                  </button>
                )}
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">{t.assistant.disclaimer}</p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => dispatch(clearChat())}
                    disabled={messages.length === 0 || status === 'generating'}
                    className="m3-btn-text !min-h-[44px]"
                  >
                    {t.assistant.clearChat}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeAssistantModel()}
                    className="m3-btn-text !min-h-[44px]"
                  >
                    {t.assistant.removeModel}
                  </button>
                </div>
              </div>
            </>
          )}
    </>
  );
}

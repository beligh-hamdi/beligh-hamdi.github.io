import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../core/store/hooks';
import { clearChat, setAssistantDraft } from '../../core/store/slices/agentSlice';
import {
  askAssistant,
  removeAssistantModel,
  retryAssistant,
  startAssistant,
  stopAssistant,
} from './controller';
import { getPageContext } from './prompt';
import { readDeviceInfo, type DeviceInfo } from './deviceInfo';
import { ASSISTANT_LOOKS, ASSISTANT_MODEL, DEFAULT_ASSISTANT_MODEL } from '../../data/tools/assistant';
import { deviceAssistantModels } from './deviceModels';
import { isAppleMobile } from '../../shared/lib/platform';
import { TONES } from '../../shared/components/tones';
import { useI18n } from '../../shared/hooks/useI18n';
import { isFileUrl } from '../../shared/lib/links';
import { MaterialSymbol } from '../../shared/components/MaterialSymbol';
import { RichText } from '../../shared/components/RichText';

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

/** Icon of a source chip: files and external links open elsewhere, site pages get their own glyph. */
function sourceIcon(url: string): string {
  if (/\.pdf($|\?)/i.test(url)) return 'picture_as_pdf';
  if (isFileUrl(url)) return url.startsWith('http') ? 'open_in_new' : 'description';
  if (url === '/') return 'home';
  if (url.startsWith('/contact')) return 'mail';
  if (url.startsWith('/blog')) return 'article';
  return 'link';
}

/** Download, model choice, chat and performance panel of the on-device assistant. Used by the drawer and the full page. */
export function AssistantChat({ pathname, navigate, active, layout, showStats, inputRef, onChooserCancel }: AssistantChatProps) {
  const dispatch = useAppDispatch();
  const { t, format, language } = useI18n();
  const { status, progress, modelCached, modelSize, messages, error, errorDetail, draft } = useAppSelector((s) => s.agent);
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
            <div className="m3-stagger-enter flex flex-col gap-3 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-secondary-container)] p-5 text-[var(--md-sys-color-on-secondary-container)]">
              <div className="flex items-start gap-3">
                <span className="m3-medallion m3-medallion-squircle !h-12 !w-12 shadow-md bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]">
                  <MaterialSymbol name="smart_toy" filled size={24} className="m3-icon-bounce" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="m3-title-medium">{t.assistant.enableTitle}</h3>
                  <p className="m3-body-medium opacity-90">
                    {modelCached ? t.assistant.enableBodyCached : format(t.assistant.enableBody, { size })}
                  </p>
                </div>
              </div>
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
              <h3 id="assistant-choose-title" className="m3-title-small flex items-center gap-2 text-[var(--md-sys-color-on-surface)]">
                <MaterialSymbol name="model_training" filled size={20} className="text-[var(--md-sys-color-primary)]" />
                {t.assistant.chooseTitle}
              </h3>
              <p className="sr-only">{format(t.assistant.chooseBody, { seconds: ASSISTANT_MODEL.choiceTimeoutSeconds })}</p>
              {isAppleMobile() && (
                <p className="flex items-start gap-2 m3-body-small text-[var(--md-sys-color-on-surface-variant)]">
                  <MaterialSymbol name="phone_iphone" size={18} className="shrink-0 text-[var(--md-sys-color-primary)]" />
                  <span>{t.assistant.appleMobileNote}</span>
                </p>
              )}
              <div className={`grid gap-3 ${layout === 'page' ? 'md:grid-cols-2' : ''}`}>
                {deviceAssistantModels().map((model) => {
                  const label = t.assistant.models[model.id as keyof typeof t.assistant.models];
                  const look = ASSISTANT_LOOKS.models[model.id] ?? ASSISTANT_LOOKS.models.e2b;
                  const tone = TONES[look.tone];
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => chooseModel(model.id)}
                      className={`group m3-tool-card flex items-start gap-3 p-4 text-left ${tone.card}`}
                    >
                      <span className={`m3-medallion m3-medallion-${look.shape} !h-12 !w-12 shadow-md ${tone.medallion}`}>
                        <MaterialSymbol name={look.icon} filled size={24} />
                      </span>
                      <span className="flex flex-col gap-0.5">
                      <span className="m3-title-small">
                        {format(t.assistant.useModel, { name: label.name })}
                        {model.default && (
                          <span className="ml-2 rounded-full bg-[color-mix(in_srgb,currentColor_16%,transparent)] px-2 py-0.5 text-xs font-bold">
                            {t.assistant.recommended}
                          </span>
                        )}
                      </span>
                      <span className="m3-body-medium text-xs opacity-85">
                        {label.description}
                      </span>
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
                <MaterialSymbol name="close" size={18} />
                <span>{t.assistant.cancel}</span>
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
                className="m3-bar"
              >
                <div className="m3-bar-fill is-top" style={{ '--p': (percent ?? 8) / 100 } as CSSProperties} />
              </div>
              <button type="button" onClick={stopAssistant} className="m3-btn-text self-start">
                <MaterialSymbol name="close" size={18} />
                <span>{t.assistant.cancel}</span>
              </button>
            </div>
          )}

          {status === 'loading' && (
            <p className="m3-body-medium flex items-center gap-3 py-4 text-[var(--md-sys-color-on-surface)]" role="status">
              <span className="m3-expressive-loader text-[var(--md-sys-color-primary)]" aria-hidden="true" />
              {t.assistant.loading}
            </p>
          )}

          {status === 'error' && error && (
            <div role="alert" className="flex flex-col gap-2 rounded-[16px] bg-[var(--md-sys-color-error-container)] p-3 text-[var(--md-sys-color-on-error-container)]">
              <p className="m3-body-medium">{t.assistant.errors[error]}</p>
              {errorDetail && (
                <p className="m3-body-small break-words opacity-80">{format(t.assistant.errorDetail, { detail: errorDetail })}</p>
              )}
              <button type="button" onClick={() => void retryAssistant()} className="m3-btn-text self-start">
                <MaterialSymbol name="refresh" size={18} />
                <span>{t.assistant.retry}</span>
              </button>
              {error === 'outOfMemory' && (
                <button type="button" onClick={() => void removeAssistantModel()} className="m3-btn-text self-start">
                  <MaterialSymbol name="delete" size={18} />
                  <span>{t.assistant.removeModel}</span>
                </button>
              )}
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
                  <div className="flex flex-col gap-3">
                    <span className="m3-title-medium flex items-center gap-2">
                      <MaterialSymbol name="tips_and_updates" filled size={20} className="m3-icon-bounce text-[var(--md-sys-color-tertiary)]" />
                      {t.assistant.suggestionsLabel}
                    </span>
                    <ul className={`grid gap-2.5 ${layout === 'page' ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
                      {suggestions.map((question, index) => {
                        const looks = ASSISTANT_LOOKS.suggestions[pageKind];
                        const look = looks[index % looks.length];
                        const tone = TONES[look.tone];
                        return (
                          <li key={question} style={{ animationDelay: `${index * 50}ms` }} className="m3-pop-in">
                            <button
                              type="button"
                              onClick={() => ask(question)}
                              className={`group m3-tool-card flex h-full min-h-[64px] w-full items-center gap-3 p-3 text-left ${tone.card}`}
                            >
                              <span className={`m3-medallion m3-medallion-${look.shape} !h-10 !w-10 shadow-sm ${tone.medallion}`}>
                                <MaterialSymbol name={look.icon} filled size={20} />
                              </span>
                              <span className="m3-body-medium font-semibold">{question}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {messages.map((message, index) => {
                  const isUser = message.role === 'user';
                  const pending = !isUser && !message.text && status === 'generating' && index === messages.length - 1;
                  return (
                    <div key={message.id} className={`m3-pop-in flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                      <span className="sr-only">{isUser ? t.assistant.you : t.assistant.assistantName}</span>
                      <div className={`flex max-w-[92%] items-end gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
                        <span
                          aria-hidden="true"
                          className={`m3-medallion ${isUser ? 'm3-medallion-clover bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]' : 'm3-medallion-squircle bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]'} !h-8 !w-8 shrink-0`}
                        >
                          <MaterialSymbol name={isUser ? 'person' : 'smart_toy'} filled size={18} />
                        </span>
                      <div
                        className={`m3-body-medium min-w-0 break-words px-4 py-2.5 ${
                          isUser
                            ? 'whitespace-pre-wrap rounded-[22px_22px_6px_22px] bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                            : 'rounded-[22px_22px_22px_6px] bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                        }`}
                      >
                        {isUser || !message.text ? (
                          <p className="whitespace-pre-wrap">{pending ? t.assistant.thinking : message.text}</p>
                        ) : (
                          <RichText text={message.text} />
                        )}
                      </div>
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
                          <span className="m3-label-medium inline-flex items-center gap-1 text-[var(--md-sys-color-on-surface-variant)]">
                            <MaterialSymbol name="library_books" size={16} />
                            {t.assistant.sources}
                          </span>
                          {message.sources.map((source) => (
                            isFileUrl(source.url) ? (
                              <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="m3-chip !min-h-[32px] text-xs">
                                <MaterialSymbol name={sourceIcon(source.url)} size={16} />
                                <span>{source.title}</span>
                                <span className="sr-only">{t.a11y.opensInNewTab}</span>
                              </a>
                            ) : (
                              <Link key={source.url} to={source.url} className="m3-chip !min-h-[32px] text-xs">
                                <MaterialSymbol name={sourceIcon(source.url)} size={16} />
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
                    <MaterialSymbol name="delete_sweep" size={18} />
                    <span>{t.assistant.clearChat}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeAssistantModel()}
                    className="m3-btn-text !min-h-[44px]"
                  >
                    <MaterialSymbol name="delete" size={18} />
                    <span>{t.assistant.removeModel}</span>
                  </button>
                </div>
              </div>
            </>
          )}
    </>
  );
}

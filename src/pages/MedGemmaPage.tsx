import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../core/store/hooks';
import { MEDGEMMA_MODEL, MEDGEMMA_TOPICS } from '../data/tools/medgemma';
import { TONES } from '../shared/components/tones';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { ArchShape, CloverShape, CookieShape } from '../shared/components/ExpressiveShapes';
import { RichText } from '../shared/components/RichText';
import {
  askMedGemma,
  clearMedGemmaChat,
  initMedGemma,
  loadMedGemma,
  recoverMedGemma,
  stopMedGemma,
  unloadMedGemma,
} from '../features/medgemma/controller';

interface Attachment {
  blob: Blob;
  url: string;
}

/** MedGemma 2 (Google's clinical model) running on the visitor's device. Education only, never advice. */
export function MedGemmaPage() {
  const { t, format, language } = useI18n();
  useDocumentTitle(t.medgemma.title);
  const m = t.medgemma;
  const { status, error, messages, fileName } = useAppSelector((state) => state.medgemma);
  const [acknowledged, setAcknowledged] = useState(false);
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const attachmentsRef = useRef<Attachment[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initMedGemma();
  }, []);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  // Leaving the page frees pictures that were never sent. Sent pictures belong to the chat, which outlives the page.
  useEffect(
    () => () => {
      attachmentsRef.current.forEach((attachment) => URL.revokeObjectURL(attachment.url));
    },
    [],
  );

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  const number = (value: number) => new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(value);
  const chatting = status === 'ready' || status === 'generating' || (status === 'error' && messages.length > 0);
  const stage = status === 'error' && !chatting ? 'idle' : status;

  const discardAttachments = () => {
    attachments.forEach((attachment) => URL.revokeObjectURL(attachment.url));
    setAttachments([]);
  };

  /** Frees the pictures shown in the chat, and any not yet sent. */
  const releaseChatImages = () => {
    messages.forEach((message) => message.images.forEach((url) => URL.revokeObjectURL(url)));
    discardAttachments();
  };

  const pickModel = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    void loadMedGemma(file);
  };

  const pickImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'));
    event.target.value = '';
    const room = MEDGEMMA_MODEL.maxNumImages - attachments.length;
    const added = files.slice(0, Math.max(0, room)).map((blob) => {
      return { blob, url: URL.createObjectURL(blob) };
    });
    setAttachments((current) => [...current, ...added]);
  };

  const ask = (text: string) => {
    if (!text.trim() || status !== 'ready') return;
    const sent = attachments;
    setDraft('');
    setAttachments([]);
    void askMedGemma(text, sent);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const clearAll = () => {
    releaseChatImages();
    clearMedGemmaChat();
  };

  const unload = () => {
    releaseChatImages();
    void unloadMedGemma();
  };

  // Move focus to the question box when the chat first appears (the setup step unmounts).
  useEffect(() => {
    if (chatting) inputRef.current?.focus({ preventScroll: true });
  }, [chatting]);

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_70%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-secondary-container)_60%,transparent)]" />
        <CloverShape className="m3-float pointer-events-none absolute -right-16 -top-20 h-72 w-72 text-[var(--md-sys-color-tertiary-container)] opacity-80" />
        <ArchShape className="m3-float pointer-events-none absolute -bottom-16 left-[8%] h-48 w-48 text-[var(--md-sys-color-primary-container)] opacity-60 [animation-delay:-3s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[16%] bottom-6 hidden h-20 w-20 text-[var(--md-sys-color-secondary-container)] opacity-90 sm:block" />
        <div className="relative z-10 flex max-w-3xl flex-col gap-4">
          <Link to="/tools" className="m3-btn-text w-fit !px-0">
            <MaterialSymbol name="arrow_back" size={18} />
            <span>{m.backToTools}</span>
          </Link>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-tertiary)]">
            <MaterialSymbol name="medical_services" filled size={16} className="m3-icon-bounce" />
            <span>{m.badge}</span>
          </span>
          <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{m.title}</h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{m.subtitle}</p>
          <p className="m3-body-medium flex items-start gap-2 text-[var(--md-sys-color-on-surface-variant)]">
            <MaterialSymbol name="lock" filled size={18} />
            <span>{m.privacy}</span>
          </p>
        </div>
      </section>

      <aside
        aria-labelledby="med-warning-title"
        className="flex items-start gap-4 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-error-container)] p-5 text-[var(--md-sys-color-on-error-container)] m3-stagger-enter"
      >
        <MaterialSymbol name="emergency" filled size={28} />
        <div className="flex flex-col gap-1">
          <h2 id="med-warning-title" className="m3-title-large">
            {m.warningTitle}
          </h2>
          <p className="m3-body-medium">{m.warning}</p>
        </div>
      </aside>

      {stage === 'unsupported' && (
        <p role="status" className="m3-card-tonal p-5 m3-body-large">
          {m.unsupported}
        </p>
      )}

      {(stage === 'idle' || (status === 'error' && !chatting)) && (
        <section aria-labelledby="med-setup-title" className="m3-card flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <h2 id="med-setup-title" className="m3-headline-small">
              {m.setupTitle}
            </h2>
            <p className="m3-body-medium mt-2 text-[var(--md-sys-color-on-surface-variant)]">{m.setupBody}</p>
          </div>
          <ol className="flex list-decimal flex-col gap-2 pl-6 m3-body-large">
            <li>{m.step1}</li>
            <li>{format(m.step2, { file: MEDGEMMA_MODEL.fileName })}</li>
            <li>{m.step3}</li>
          </ol>
          <a
            href={MEDGEMMA_MODEL.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="m3-btn-outlined w-fit"
          >
            <MaterialSymbol name="open_in_new" size={18} />
            <span>{m.openRepo}</span>
            <span className="sr-only">{t.a11y.opensInNewTab}</span>
          </a>
          <label className="flex items-start gap-3 m3-body-large">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--md-sys-color-primary)]"
            />
            <span>{m.acknowledge}</span>
          </label>
          <label
            className={`m3-btn-filled w-fit has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--md-sys-color-primary)] ${
              acknowledged ? 'cursor-pointer' : 'pointer-events-none opacity-40'
            }`}
          >
            <MaterialSymbol name="upload_file" filled size={18} />
            <span>{m.chooseFile}</span>
            <input type="file" accept=".litertlm" disabled={!acknowledged} onChange={pickModel} className="sr-only" />
          </label>
          {status === 'error' && error && (
            <p role="alert" className="rounded-[16px] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)]">
              {m.errors[error]}
            </p>
          )}
        </section>
      )}

      {stage === 'loading' && (
        <p role="status" className="m3-card flex items-center gap-3 p-5 m3-body-large">
          <span className="m3-expressive-loader" aria-hidden="true" />
          {m.loading}
        </p>
      )}

      {chatting && (
        <section className="m3-card flex flex-col gap-4 p-4 sm:p-6">
          <div ref={logRef} role="log" aria-live="polite" aria-busy={status === 'generating'} aria-label={m.conversation} className="flex max-h-[60vh] min-h-[160px] flex-col gap-3 overflow-y-auto">
            {messages.length === 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="m3-title-large flex items-center gap-2">
                  <MaterialSymbol name="tips_and_updates" filled size={22} className="m3-icon-bounce text-[var(--md-sys-color-tertiary)]" />
                  <span>{m.suggestionsLabel}</span>
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {m.suggestions.map((suggestion, index) => {
                    const topic = MEDGEMMA_TOPICS[index % MEDGEMMA_TOPICS.length];
                    const tone = TONES[topic.tone];
                    return (
                      <li key={suggestion} style={{ animationDelay: `${index * 45}ms` }} className="m3-pop-in">
                        <button
                          type="button"
                          onClick={() => ask(suggestion)}
                          className={`group m3-tool-card flex h-full min-h-[88px] w-full items-start gap-3 p-4 text-left ${tone.card}`}
                        >
                          <span className={`m3-medallion m3-medallion-${topic.shape} !h-12 !w-12 shadow-md ${tone.medallion}`}>
                            <MaterialSymbol name={topic.icon} filled size={24} />
                          </span>
                          <span className="flex flex-col gap-0.5">
                            <span className="m3-label-medium font-bold uppercase tracking-wide opacity-80">{m.topics[index]}</span>
                            <span className="m3-body-medium font-semibold">{suggestion}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {messages.map((message) => (
              <article
                key={message.id}
                className={`flex max-w-[92%] flex-col gap-2 rounded-[20px] px-4 py-3 ${
                  message.role === 'user'
                    ? 'self-end bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                    : 'self-start bg-[var(--md-sys-color-surface-container)]'
                }`}
              >
                <span className="m3-label-medium font-bold">{message.role === 'user' ? m.you : m.assistantName}</span>
                {message.images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {message.images.map((url, i) => (
                      <img key={url} src={url} alt={format(m.imageAlt, { number: i + 1 })} className="h-20 w-20 rounded-[12px] object-cover" />
                    ))}
                  </div>
                )}
                {message.role === 'assistant' && message.text ? (
                  <RichText text={message.text} />
                ) : (
                  <p className="m3-body-large whitespace-pre-wrap">
                    {message.text || (message.role === 'assistant' && status === 'generating' ? m.thinking : '')}
                  </p>
                )}
                {message.stats && (
                  <p className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {format(m.speed, {
                      speed: number(message.stats.decodeTokensPerSecond),
                      count: message.stats.decodeTokens,
                      seconds: number(message.stats.firstTokenSeconds),
                    })}
                  </p>
                )}
              </article>
            ))}
          </div>

          {status === 'error' && error && (
            <div role="alert" className="flex flex-col gap-2 rounded-[16px] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)]">
              <p className="m3-body-medium">{m.errors[error]}</p>
              <button type="button" onClick={recoverMedGemma} className="m3-btn-text self-start">
                {m.retry}
              </button>
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {attachments.map((attachment, i) => (
                <img key={attachment.url} src={attachment.url} alt={format(m.imageAlt, { number: i + 1 })} className="h-14 w-14 rounded-[12px] object-cover" />
              ))}
              <span role="status" className="m3-label-large">
                {format(m.attachedCount, { count: attachments.length })}
              </span>
              <button type="button" onClick={discardAttachments} className="m3-btn-text">
                {m.removeImages}
              </button>
            </div>
          )}

          <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
            <label htmlFor="med-input" className="sr-only">
              {m.inputLabel}
            </label>
            <input
              id="med-input"
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={m.inputPlaceholder}
              autoComplete="off"
              className="m3-input min-w-[200px] flex-1"
            />
            <label
              className="m3-icon-btn cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--md-sys-color-primary)]"
              title={m.attach}
            >
              <MaterialSymbol name="add_photo_alternate" filled size={22} />
              <span className="sr-only">{m.attach}</span>
              <input type="file" accept="image/*" multiple onChange={pickImages} className="sr-only" />
            </label>
            {status === 'generating' ? (
              <button type="button" onClick={stopMedGemma} className="m3-btn-tonal !min-h-[48px]">
                <MaterialSymbol name="stop" filled size={18} />
                <span>{m.stop}</span>
              </button>
            ) : (
              <button type="submit" disabled={!draft.trim() || status !== 'ready'} className="m3-btn-filled !min-h-[48px]">
                <MaterialSymbol name="send" filled size={18} />
                <span>{m.send}</span>
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]">{fileName ? format(m.loaded, { file: fileName }) : ''}</p>
            <div className="flex gap-1">
              <button type="button" onClick={clearAll} className="m3-btn-text">
                {m.clearChat}
              </button>
              <button type="button" onClick={unload} className="m3-btn-text">
                {m.unload}
              </button>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="med-how-title" className="m3-card p-6 sm:p-8">
        <h2 id="med-how-title" className="m3-headline-small">
          {m.howTitle}
        </h2>
        <ul className="mt-4 flex list-disc flex-col gap-3 pl-6 m3-body-large text-[var(--md-sys-color-on-surface-variant)]">
          {m.how.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

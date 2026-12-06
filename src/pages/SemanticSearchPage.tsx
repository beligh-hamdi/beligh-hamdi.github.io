import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../core/store/hooks';
import { EMBEDDING_MODELS } from '../data/search/embedding';
import { useI18n } from '../shared/hooks/useI18n';
import { isFileUrl } from '../shared/lib/links';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { TONES } from '../shared/components/tones';
import { CloverShape, CookieShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';
import {
  embedImages,
  ensureLanguage,
  getCachedModelId,
  initEmbedding,
  passagesNearVector,
  removeEmbeddingModel,
  retryEmbedding,
  searchEmbedding,
  startEmbedding,
  stopEmbedding,
} from '../features/embedding/controller';
import { cosine } from '../features/embedding/rank';
import type { Hit, SearchMode } from '../features/embedding/search';

interface UserImage {
  id: string;
  name: string;
  url: string;
  vector: Float32Array;
}

interface ResultsView {
  query: string;
  hits: Hit[];
  seconds: number;
  /** Set when the results come from a picture rather than a text query. */
  pictureName?: string;
}

const MODES: SearchMode[] = ['hybrid', 'semantic', 'keyword'];

/** Each model choice gets its own color, icon and medallion shape (presentation only). */
const MODEL_LOOKS = [
  { tone: 'primary', shape: 'squircle', icon: 'text_fields' },
  { tone: 'secondary', shape: 'clover', icon: 'image_search' },
  { tone: 'tertiary', shape: 'arch', icon: 'memory' },
] as const;

const SNIPPET_CHARS = 240;
const snippet = (text: string) => (text.length > SNIPPET_CHARS ? `${text.slice(0, SNIPPET_CHARS).trimEnd()}…` : text);

/** On-device semantic search over the site with EmbeddingGemma 2 (text, and images with a vision model). */
export function SemanticSearchPage() {
  const { t, format, language } = useI18n();
  useDocumentTitle(t.semantic.title);
  const { status, error, progress, indexProgress, indexInfo, modelCached, modelId, vision } = useAppSelector(
    (state) => state.embedding,
  );
  const s = t.semantic;
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('hybrid');
  const [results, setResults] = useState<ResultsView | null>(null);
  const [busy, setBusy] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [images, setImages] = useState<UserImage[]>([]);
  const [imageMatches, setImageMatches] = useState<UserImage[]>([]);
  const imagesRef = useRef<UserImage[]>([]);
  const mountedRef = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void initEmbedding();
  }, []);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  // Free the picture previews when leaving the page.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url));
    };
  }, []);

  const percent = progress?.total ? Math.min(100, Math.round((progress.loaded / progress.total) * 100)) : null;
  const indexPercent = indexProgress?.total ? Math.round((indexProgress.done / indexProgress.total) * 100) : 0;
  const loadedModel = EMBEDDING_MODELS.find((model) => model.id === modelId);
  const modelName = loadedModel ? s.models[loadedModel.id as keyof typeof s.models].name : '';
  const number = (value: number, digits = 1) => new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value);
  const cachedModelId = modelCached ? getCachedModelId() : null;

  const runSearch = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setSearchError(false);
    try {
      const outcome = await searchEmbedding(trimmed, mode, language);
      setResults({ query: trimmed, hits: outcome.hits, seconds: outcome.seconds });
      setImageMatches(
        [...images]
          .map((image) => ({ image, score: cosine(outcome.queryVector, image.vector) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 3)
          .map((entry) => entry.image),
      );
    } catch {
      setSearchError(true);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch(query);
  };

  const addImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'));
    event.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setSearchError(false);
    try {
      const vectors = await embedImages(files);
      const added = files.map((file, i) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${i}`,
        name: file.name,
        url: URL.createObjectURL(file),
        vector: vectors[i],
      }));
      if (!mountedRef.current) {
        added.forEach((image) => URL.revokeObjectURL(image.url));
        return;
      }
      setImages((current) => [...current, ...added]);
    } catch {
      if (mountedRef.current) setSearchError(true);
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const clearImages = () => {
    images.forEach((image) => URL.revokeObjectURL(image.url));
    setImages([]);
    setImageMatches([]);
  };

  const relatedTo = async (image: UserImage) => {
    if (busy) return;
    setBusy(true);
    setSearchError(false);
    try {
      // The passages must be in the current language before they are compared.
      await ensureLanguage(language);
      const started = performance.now();
      const hits = passagesNearVector(image.vector, 5);
      if (!mountedRef.current) return;
      setResults({
        query: image.name,
        hits,
        seconds: (performance.now() - started) / 1000,
        pictureName: image.name,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError') && mountedRef.current) setSearchError(true);
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-primary-container)_60%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_60%,transparent)]" />
        <CookieShape className="m3-float pointer-events-none absolute -right-16 -top-20 h-72 w-72 text-[var(--md-sys-color-primary-container)] opacity-80" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 text-[var(--md-sys-color-secondary-container)] opacity-60 [animation-delay:-4s]" />
        <CloverShape className="m3-spin-slow pointer-events-none absolute right-[18%] bottom-6 hidden h-20 w-20 text-[var(--md-sys-color-tertiary-container)] opacity-90 sm:block" />
        <div className="relative z-10 flex flex-col gap-5 max-w-3xl">
          <Link to="/tools" className="m3-btn-text w-fit !px-0">
            <MaterialSymbol name="arrow_back" size={18} />
            <span>{s.backToTools}</span>
          </Link>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-primary)]">
            <MaterialSymbol name="travel_explore" filled size={16} className="m3-icon-bounce" />
            <span>{s.badge}</span>
          </span>
          <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{s.title}</h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{s.subtitle}</p>
          <p className="m3-pop-in inline-flex w-fit items-start gap-2 rounded-full border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_70%,transparent)] bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-lowest)_80%,transparent)] px-4 py-2 m3-label-large text-[var(--md-sys-color-on-surface)] backdrop-blur">
            <MaterialSymbol name="lock" filled size={18} className="mt-0.5 text-[var(--md-sys-color-primary)]" />
            <span>{s.privacy}</span>
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        {status === 'unsupported' && (
          <p role="status" className="m3-card-tonal p-5 m3-body-large">
            {s.unsupported}
          </p>
        )}

        {status === 'idle' && (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="m3-headline-small">{s.chooseTitle}</h2>
              <p className="m3-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">{s.chooseBody}</p>
            </div>
            <ul className="grid gap-4 md:grid-cols-3">
              {EMBEDDING_MODELS.map((model, index) => {
                const copy = s.models[model.id as keyof typeof s.models];
                const look = MODEL_LOOKS[index % MODEL_LOOKS.length];
                const tone = TONES[look.tone];
                return (
                  <li key={model.id} style={{ animationDelay: `${index * 90}ms` }} className={`group m3-tool-card m3-stagger-enter flex flex-col gap-3 p-5 ${tone.card}`}>
                    <div className={`m3-medallion m3-medallion-${look.shape} !h-12 !w-12 shadow-md ${tone.medallion}`}>
                      <MaterialSymbol name={look.icon} filled size={24} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="m3-title-large">{copy.name}</h3>
                      {model.default && (
                        <span className="rounded-full bg-[var(--md-sys-color-primary-container)] px-2.5 py-0.5 m3-label-medium font-bold text-[var(--md-sys-color-on-primary-container)]">
                          {s.recommended}
                        </span>
                      )}
                    </div>
                    <p className="m3-body-medium flex-1 text-[var(--md-sys-color-on-surface-variant)]">{copy.description}</p>
                    <p className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]">
                      {copy.modalities} · {format(s.sizeMb, { size: model.sizeMb })}
                      {cachedModelId === model.id ? ` · ${s.downloaded}` : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startEmbedding(model.id)}
                      className={model.default ? 'm3-btn-filled' : 'm3-btn-tonal'}
                    >
                      <MaterialSymbol name="download" filled size={18} />
                      <span>{format(s.useModel, { name: copy.name })}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {status === 'downloading' && (
          <div className="m3-card flex flex-col gap-3 p-5">
            <p role="status" className="flex items-center gap-3 m3-body-large">
              <span className="m3-expressive-loader text-[var(--md-sys-color-primary)]" aria-hidden="true" />
              {percent === null ? s.downloadingUnknown : format(s.downloading, { percent })}
            </p>
            <div
              role="progressbar"
              aria-label={s.downloadingUnknown}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent ?? undefined}
              className="m3-bar"
            >
              <div className="m3-bar-fill is-top" style={{ '--p': (percent ?? 8) / 100 } as CSSProperties} />
            </div>
            <button type="button" onClick={stopEmbedding} className="m3-btn-text self-start">
              {s.cancel}
            </button>
          </div>
        )}

        {status === 'loading' && (
          <p role="status" className="m3-card flex items-center gap-3 p-5 m3-body-large">
            <span className="m3-expressive-loader text-[var(--md-sys-color-tertiary)]" aria-hidden="true" />
            {s.loading}
          </p>
        )}

        {status === 'indexing' && (
          <div className="m3-card flex flex-col gap-3 p-5">
            <p role="status" className="m3-body-large">
              {format(s.indexing, { done: indexProgress?.done ?? 0, total: indexProgress?.total ?? 0 })}
            </p>
            <div
              role="progressbar"
              aria-label={s.indexingHint}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={indexPercent}
              className="m3-bar"
            >
              <div className="m3-bar-fill is-top" style={{ '--p': indexPercent / 100 } as CSSProperties} />
            </div>
            <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{s.indexingHint}</p>
            <button type="button" onClick={stopEmbedding} className="m3-btn-text self-start">
              {s.cancel}
            </button>
          </div>
        )}

        {status === 'error' && error && (
          <div role="alert" className="flex flex-col gap-2 rounded-[20px] bg-[var(--md-sys-color-error-container)] p-5 text-[var(--md-sys-color-on-error-container)]">
            <p className="m3-body-large">{t.assistant.errors[error]}</p>
            <button type="button" onClick={() => void retryEmbedding()} className="m3-btn-text self-start">
              {s.retry}
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="flex flex-col gap-6">
            <form onSubmit={submit} className="flex flex-col gap-4" role="search">
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="semantic-query" className="sr-only">
                  {s.searchLabel}
                </label>
                <input
                  id="semantic-query"
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={s.searchPlaceholder}
                  autoComplete="off"
                  className="m3-input flex-1"
                />
                <button type="submit" disabled={!query.trim() || busy} className="m3-btn-filled">
                  <MaterialSymbol name="search" filled size={18} />
                  <span>{busy ? s.searching : s.searchAction}</span>
                </button>
              </div>

              <div role="group" aria-label={s.modeLabel} className="flex flex-wrap gap-2">
                {MODES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mode === value}
                    onClick={() => setMode(value)}
                    className={`m3-chip ${mode === value ? 'is-active' : ''}`}
                  >
                    {mode === value && <MaterialSymbol name="check" filled size={17} />}
                    <span>{s.modes[value]}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]">{s.suggestionsLabel}</span>
                {s.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setQuery(suggestion);
                      void runSearch(suggestion);
                    }}
                    className="m3-chip"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </form>

            {searchError && (
              <p role="alert" className="rounded-[16px] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)]">
                {t.assistant.errors.generateFailed}
              </p>
            )}

            {results && (
              <section aria-labelledby="semantic-results-title" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="semantic-results-title" className="m3-headline-small">
                    {results.pictureName ? format(s.relatedTo, { name: results.pictureName }) : s.results}
                  </h2>
                  <p role="status" className="m3-label-large text-[var(--md-sys-color-on-surface-variant)]">
                    {format(s.resultsSummary, { count: results.hits.length, seconds: number(results.seconds, 2) })}
                  </p>
                </div>
                {results.hits.length === 0 ? (
                  <p className="m3-card-tonal p-5 m3-body-large">{s.noResults}</p>
                ) : (
                  <ol className="flex flex-col gap-3">
                    {results.hits.map((hit) => (
                      <li key={hit.chunk.id} className="m3-card flex flex-col gap-2 p-5">
                        <div className="flex flex-wrap items-center gap-2 m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                          <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 font-bold text-[var(--md-sys-color-on-secondary-container)]">
                            {s.kinds[hit.chunk.kind]}
                          </span>
                          <span>
                            {hit.semantic === null
                              ? s.wordMatch
                              : format(s.match, { percent: Math.max(0, Math.round(hit.semantic * 100)) })}
                          </span>
                        </div>
                        {isFileUrl(hit.chunk.url) ? (
                          <a
                            href={hit.chunk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="m3-title-large text-[var(--md-sys-color-primary)] hover:underline"
                          >
                            {hit.chunk.title}
                            <span className="sr-only"> {t.a11y.opensInNewTab}</span>
                          </a>
                        ) : (
                          <Link to={hit.chunk.url} className="m3-title-large text-[var(--md-sys-color-primary)] hover:underline">
                            {hit.chunk.title}
                          </Link>
                        )}
                        <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{snippet(hit.chunk.text)}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            )}

            <section aria-labelledby="semantic-images-title" className="m3-card-tonal flex flex-col gap-3 p-5">
              <h2 id="semantic-images-title" className="m3-title-large">
                {s.imagesTitle}
              </h2>
              {vision ? (
                <>
                  <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{s.imagesBody}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="m3-btn-tonal cursor-pointer has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--md-sys-color-primary)]">
                      <MaterialSymbol name="add_photo_alternate" filled size={18} />
                      <span>{s.addImages}</span>
                      <input type="file" accept="image/*" multiple onChange={(event) => void addImages(event)} className="sr-only" />
                    </label>
                    {images.length > 0 && (
                      <>
                        <span role="status" className="m3-label-large">
                          {format(s.imagesAdded, { count: images.length })}
                        </span>
                        <button type="button" onClick={clearImages} className="m3-btn-text">
                          {s.clearImages}
                        </button>
                      </>
                    )}
                  </div>
                  {images.length > 0 && (
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {images.map((image) => (
                        <li key={image.id} className="flex flex-col gap-2">
                          <img
                            src={image.url}
                            alt={format(s.imageAlt, { name: image.name })}
                            className="aspect-square w-full rounded-[16px] object-cover"
                          />
                          <button type="button" onClick={() => void relatedTo(image)} className="m3-btn-text !min-h-[44px]">
                            {s.relatedArticles}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {imageMatches.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="m3-title-medium">{s.imageMatches}</h3>
                      <ul className="flex flex-wrap gap-2">
                        {imageMatches.map((image) => (
                          <li key={image.id}>
                            <img src={image.url} alt={format(s.imageAlt, { name: image.name })} className="h-20 w-20 rounded-[12px] object-cover" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{s.imagesNeedVision}</p>
              )}
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                {indexInfo
                  ? format(s.ready, { passages: indexInfo.passages, model: modelName, seconds: number(indexInfo.seconds) })
                  : modelName}
              </p>
              <button type="button" onClick={() => void removeEmbeddingModel()} className="m3-btn-text">
                {s.removeModel}
              </button>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="semantic-how-title" className="m3-card p-6 sm:p-8">
        <h2 id="semantic-how-title" className="m3-headline-small">
          {s.howTitle}
        </h2>
        <ol className="mt-4 flex list-decimal flex-col gap-3 pl-6 m3-body-large text-[var(--md-sys-color-on-surface-variant)]">
          {s.howSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}

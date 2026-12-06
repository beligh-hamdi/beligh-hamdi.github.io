import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../core/store/hooks';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { TONES } from '../shared/components/tones';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { CloverShape, CookieShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';
import { LAYA, LAYA_PRESETS, LAYA_TOTAL_BYTES, localizePreset } from '../data/tools/laya';
import {
  initLaya,
  judgeText,
  removeLayaModel,
  retryLaya,
  startLaya,
  stopLaya,
  unloadLaya,
  type JudgeOutcome,
} from '../features/laya/controller';
import type { LayaQuestion } from '../features/laya/sequence';

const percentOf = (value: number) => Math.round(value * 100);

type Format = LayaQuestion['type'];

/** Each decision format has its own color, icon and medallion shape, so it reads at a glance. */
const FORMATS: Record<Format, { icon: string; tone: 'primary' | 'secondary' | 'tertiary'; shape: 'squircle' | 'clover' | 'arch' | 'pill' }> = {
  choice: { icon: 'call_split', tone: 'tertiary', shape: 'clover' },
  score: { icon: 'stairs', tone: 'secondary', shape: 'squircle' },
  noul: { icon: 'toggle_on', tone: 'primary', shape: 'pill' },
};

/** A tiny picture of what each format answers with (decorative). */
function FormatSketch({ type }: { type: Format }) {
  if (type === 'choice') {
    return (
      <div aria-hidden="true" className="flex w-full flex-col gap-1.5">
        {[0.82, 0.34, 0.16].map((value, i) => (
          <div key={value} className="m3-bar !h-2.5 !bg-[color-mix(in_srgb,currentColor_14%,transparent)]">
            <div className={`m3-bar-fill ${i === 0 ? 'is-top' : ''}`} style={{ '--p': value, '--delay': `${i * 90}ms` } as CSSProperties} />
          </div>
        ))}
      </div>
    );
  }
  if (type === 'score') {
    return (
      <div aria-hidden="true" className="relative flex h-7 w-full items-center justify-between px-3">
        <div className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,currentColor_14%,transparent)]" />
        {[0, 1, 2, 3, 4].map((dot) => (
          <span key={dot} className={`m3-scale-dot relative ${dot <= 2 ? 'is-on' : ''}`} />
        ))}
        <span className="m3-scale-marker" style={{ '--p': 0.58 } as CSSProperties} />
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="flex h-7 w-full items-center">
      <span className="relative inline-flex h-7 w-14 items-center rounded-full bg-[var(--md-sys-color-primary)] px-1">
        <span className="m3-pop-in ml-auto h-5 w-5 rounded-full bg-[var(--md-sys-color-on-primary)]" />
      </span>
      <span className="ml-3 m3-label-large font-bold">0.8</span>
    </div>
  );
}

/** On-device decisions with Laya: a text, a few typed questions, one forward pass per answer, and a confidence gate. */
export function JudgePage() {
  const { t, format: format_, language } = useI18n();
  const j = t.judge;
  useDocumentTitle(j.title);
  const { status, error, progress, modelCached } = useAppSelector((state) => state.laya);
  const [presetId, setPresetId] = useState(LAYA_PRESETS[0].id);
  const preset = useMemo(
    () => localizePreset(LAYA_PRESETS.find((entry) => entry.id === presetId) ?? LAYA_PRESETS[0], language),
    [presetId, language],
  );
  const [state, setState] = useState(preset.state);
  const [questions, setQuestions] = useState<LayaQuestion[]>(preset.questions);
  const [extra, setExtra] = useState('');
  const [threshold, setThreshold] = useState(LAYA.thresholds.default);
  const [outcome, setOutcome] = useState<(JudgeOutcome & { questions: LayaQuestion[] }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [judgeError, setJudgeError] = useState(false);

  useEffect(() => {
    void initLaya();
  }, []);

  const shown = useRef({ presetId, preset });
  /** Bumped whenever the text or questions are replaced, so an answer for the old ones is dropped. */
  const runToken = useRef(0);

  // A new example replaces the text and the questions. A language switch only does so while they are still the
  // untouched example, so the visitor's own text and added questions are kept.
  useEffect(() => {
    const previous = shown.current;
    const untouched =
      state === previous.preset.state &&
      questions.length === previous.preset.questions.length &&
      questions.every((question, i) => question.id === previous.preset.questions[i].id);
    shown.current = { presetId, preset };
    if (presetId === previous.presetId && !untouched) return;
    runToken.current += 1;
    setState(preset.state);
    setQuestions(preset.questions);
    setOutcome(null);
    // Only the example (and its language) decides; the current edits are read, not watched.
  }, [preset]);

  const labelsOf = (question: LayaQuestion) =>
    question.type === 'noul' ? [j.no, j.yes] : (question.options ?? []).map((option) => option.key);

  const percent = progress?.total ? Math.min(100, Math.round((progress.loaded / progress.total) * 100)) : null;
  const sizeMb = Math.round(LAYA_TOTAL_BYTES / 1_000_000);
  const number = (value: number, digits = 2) => new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value);

  const addQuestion = (event: FormEvent) => {
    event.preventDefault();
    const text = extra.trim();
    if (!text || questions.length >= LAYA.limits.maxQuestions) return;
    setQuestions((current) => [...current, { id: `custom-${Date.now()}`, type: 'noul', instructions: text }]);
    setExtra('');
    setOutcome(null);
  };

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !state.trim() || !questions.length) return;
    const token = (runToken.current += 1);
    setBusy(true);
    setJudgeError(false);
    try {
      const result = await judgeText(state.trim().slice(0, LAYA.limits.maxStateChars), questions);
      if (token === runToken.current) setOutcome({ ...result, questions });
    } catch {
      if (token === runToken.current) setJudgeError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_60%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-secondary-container)_65%,transparent)]" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-20 -top-24 h-72 w-72 text-[var(--md-sys-color-tertiary-container)] opacity-70" />
        <CloverShape className="m3-float pointer-events-none absolute -bottom-24 -left-14 h-60 w-60 text-[var(--md-sys-color-primary-container)] opacity-60 [animation-delay:-4s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[16%] bottom-6 hidden h-24 w-24 text-[var(--md-sys-color-secondary-container)] opacity-80 sm:block" />
        <div className="relative z-10 flex flex-col gap-5 max-w-3xl">
          <Link to="/tools" className="m3-btn-text w-fit !px-0">
            <MaterialSymbol name="arrow_back" size={18} />
            <span>{j.backToTools}</span>
          </Link>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-tertiary)]">
            <MaterialSymbol name="gavel" filled size={16} className="m3-icon-bounce" />
            <span>{j.badge}</span>
          </span>
          <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{j.title}</h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{j.subtitle}</p>
          <p className="m3-pop-in inline-flex w-fit items-start gap-2 rounded-full border border-[color-mix(in_srgb,var(--md-sys-color-outline-variant)_70%,transparent)] bg-[color-mix(in_srgb,var(--md-sys-color-surface-container-lowest)_80%,transparent)] px-4 py-2 m3-label-large text-[var(--md-sys-color-on-surface)] backdrop-blur">
            <MaterialSymbol name="lock" filled size={18} className="mt-0.5 text-[var(--md-sys-color-primary)]" />
            <span>{j.privacy}</span>
          </p>
        </div>
      </section>

      <section aria-labelledby="judge-primitives" className="flex flex-col gap-4">
        <div>
          <h2 id="judge-primitives" className="m3-headline-medium">
            {j.primitivesTitle}
          </h2>
          <p className="m3-body-large mt-1 text-[var(--md-sys-color-on-surface-variant)]">{j.primitivesIntro}</p>
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {(['choice', 'score', 'noul'] as const).map((type, index) => {
            const format = FORMATS[type];
            const tone = TONES[format.tone];
            return (
              <li key={type} style={{ animationDelay: `${index * 90 + 100}ms` }} className="m3-stagger-enter">
                <div className={`group m3-tool-card relative flex h-full flex-col gap-4 overflow-hidden p-6 ${tone.card}`}>
                  <div className={`m3-medallion m3-medallion-${format.shape} !h-14 !w-14 shadow-md ${tone.medallion}`}>
                    <MaterialSymbol name={format.icon} filled size={28} />
                  </div>
                  <h3 className="m3-headline-small">{j.primitives[type].name}</h3>
                  <p className="m3-body-medium flex-1 opacity-90">{j.primitives[type].body}</p>
                  <FormatSketch type={type} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-6">
        {status === 'unsupported' && (
          <p role="status" className="m3-card-tonal p-5 m3-body-large">
            {j.unsupported}
          </p>
        )}

        {status === 'idle' && (
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-[var(--m3-shape-2xl)] bg-[var(--md-sys-color-secondary-container)] p-6 text-[var(--md-sys-color-on-secondary-container)] sm:p-8 m3-stagger-enter">
            <CookieShape className="m3-float pointer-events-none absolute -right-10 -top-12 h-44 w-44 opacity-25" />
            <div className="relative flex items-start gap-4">
              <div className="m3-medallion m3-medallion-arch !h-14 !w-14 shadow-md bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]">
                <MaterialSymbol name="memory" filled size={28} />
              </div>
              <div>
                <h2 className="m3-headline-small">{j.setupTitle}</h2>
                <p className="m3-body-medium mt-1 opacity-90">{j.setupBody}</p>
              </div>
            </div>
            <p className="relative m3-label-large font-bold">
              {format_(j.sizeMb, { size: sizeMb })}
              {modelCached ? ` · ${j.downloaded}` : ''}
            </p>
            <div className="relative flex flex-wrap gap-3">
              <button type="button" onClick={() => void startLaya()} className="m3-btn-filled">
                <MaterialSymbol name={modelCached ? 'play_arrow' : 'download'} filled size={18} />
                <span>{modelCached ? j.load : j.download}</span>
              </button>
              {modelCached && (
                <button type="button" onClick={() => void removeLayaModel()} className="m3-btn-text">
                  {j.remove}
                </button>
              )}
              <a href={LAYA.repoUrl} target="_blank" rel="noopener noreferrer" className="m3-btn-text">
                {j.modelPage}
              </a>
            </div>
          </div>
        )}

        {status === 'downloading' && (
          <div className="m3-card flex flex-col gap-4 p-6">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="m3-expressive-loader text-[var(--md-sys-color-primary)]" />
              <p role="status" className="m3-title-large">
                {percent === null ? j.downloadingUnknown : format_(j.downloading, { percent })}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label={j.downloadingUnknown}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent ?? undefined}
              className="m3-bar"
            >
              <div className="m3-bar-fill is-top" style={{ '--p': (percent ?? 8) / 100 } as CSSProperties} />
            </div>
            <button type="button" onClick={stopLaya} className="m3-btn-text self-start">
              {j.cancel}
            </button>
          </div>
        )}

        {status === 'loading' && (
          <p role="status" className="m3-card flex items-center gap-3 p-6 m3-title-large">
            <span aria-hidden="true" className="m3-expressive-loader text-[var(--md-sys-color-tertiary)]" />
            {j.loading}
          </p>
        )}

        {status === 'error' && error && (
          <div role="alert" className="flex flex-col gap-2 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-error-container)] p-5 text-[var(--md-sys-color-on-error-container)]">
            <p className="m3-body-large">{t.assistant.errors[error]}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void retryLaya()} className="m3-btn-text">
                {j.retry}
              </button>
              {modelCached && (
                <button type="button" onClick={() => void removeLayaModel().then(() => initLaya())} className="m3-btn-text">
                  {j.remove}
                </button>
              )}
            </div>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={run} className="flex flex-col gap-8">
            <div role="group" aria-labelledby="judge-preset-label" className="flex flex-col gap-3">
              <h2 id="judge-preset-label" className="m3-title-large">
                {j.presetLabel}
              </h2>
              <div className="flex flex-wrap gap-2">
                {LAYA_PRESETS.map((entry) => {
                  const active = entry.id === presetId;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      aria-pressed={active}
                      disabled={busy}
                      onClick={() => setPresetId(entry.id)}
                      className={`m3-chip ${active ? 'is-active' : ''}`}
                    >
                      {active && <MaterialSymbol name="check" filled size={17} />}
                      <span>{j.presets[entry.id as keyof typeof j.presets]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="judge-state" className="m3-title-large">
                {j.stateLabel}
              </label>
              <textarea
                id="judge-state"
                value={state}
                onChange={(event) => setState(event.target.value)}
                rows={5}
                maxLength={LAYA.limits.maxStateChars}
                className="m3-input min-h-32"
              />
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="m3-title-large">{j.questionsTitle}</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {questions.map((question, index) => {
                  const format = FORMATS[question.type];
                  const tone = TONES[format.tone];
                  return (
                    <li
                      key={question.id}
                      style={{ animationDelay: `${index * 60}ms` }}
                      className={`m3-pop-in flex items-start gap-3 rounded-[var(--m3-shape-xl)] p-4 ${tone.card}`}
                    >
                      <div className={`m3-medallion m3-medallion-${format.shape} !h-11 !w-11 ${tone.medallion}`}>
                        <MaterialSymbol name={format.icon} filled size={22} />
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <span className="m3-body-large font-semibold">{question.instructions}</span>
                        <span className="m3-label-medium opacity-80">
                          {j.types[question.type]} · {labelsOf(question).join(' / ')}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={format_(j.removeQuestion, { question: question.instructions })}
                        disabled={busy}
                        onClick={() => {
                          setQuestions((current) => current.filter((entry) => entry.id !== question.id));
                          setOutcome(null);
                        }}
                        className="m3-icon-btn shrink-0"
                      >
                        <MaterialSymbol name="close" size={20} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="judge-extra" className="sr-only">
                  {j.addLabel}
                </label>
                <input
                  id="judge-extra"
                  value={extra}
                  onChange={(event) => setExtra(event.target.value)}
                  placeholder={j.addPlaceholder}
                  autoComplete="off"
                  className="m3-input flex-1"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') addQuestion(event);
                  }}
                />
                <button
                  type="button"
                  onClick={addQuestion}
                  disabled={busy || !extra.trim() || questions.length >= LAYA.limits.maxQuestions}
                  className="m3-btn-tonal"
                >
                  <MaterialSymbol name="add" size={18} />
                  <span>{j.add}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-surface-container-low)] p-5">
              <label htmlFor="judge-threshold" className="m3-title-medium">
                {format_(j.thresholdLabel, { percent: percentOf(threshold) })}
              </label>
              <input
                id="judge-threshold"
                type="range"
                min={LAYA.thresholds.min}
                max={LAYA.thresholds.max}
                step={LAYA.thresholds.step}
                value={threshold}
                onChange={(event) => setThreshold(Number(event.target.value))}
                className="h-11 w-full accent-[var(--md-sys-color-primary)] sm:max-w-sm"
              />
              <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{j.thresholdHint}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy || !state.trim() || !questions.length} className="m3-btn-filled">
                {busy ? <span aria-hidden="true" className="m3-expressive-loader" /> : <MaterialSymbol name="gavel" filled size={18} />}
                <span>{busy ? j.running : j.run}</span>
              </button>
              <button type="button" disabled={busy} onClick={() => void unloadLaya()} className="m3-btn-text">
                {j.unload}
              </button>
            </div>

            {judgeError && (
              <p role="alert" className="rounded-[var(--m3-shape-xl)] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)] m3-body-large">
                {j.judgeError}
              </p>
            )}

            {outcome && (
              <section aria-labelledby="judge-results" className="flex flex-col gap-4">
                <div>
                  <h2 id="judge-results" className="m3-headline-medium">
                    {j.resultsTitle}
                  </h2>
                  <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {format_(j.timing, { count: outcome.answers.length, seconds: number(outcome.seconds) })}
                  </p>
                </div>
                <ul className="grid gap-4 lg:grid-cols-2">
                  {outcome.answers.map((answer, index) => {
                    const question = outcome.questions[index];
                    const kind = FORMATS[answer.type];
                    const tone = TONES[kind.tone];
                    const options = labelsOf(question);
                    const topIndex = answer.type === 'noul' ? ((answer.yes ?? 0) >= 0.5 ? 1 : 0) : (answer.choiceIndex ?? answer.probabilities.indexOf(Math.max(...answer.probabilities)));
                    const verdict =
                      answer.type === 'choice'
                        ? options[answer.choiceIndex ?? 0]
                        : answer.type === 'noul'
                          ? (answer.yes ?? 0) >= 0.5
                            ? j.yes
                            : j.no
                          : `${number(answer.score ?? 0)} / ${options.length - 1}`;
                    const automatic = answer.confidence >= threshold;
                    return (
                      <li
                        key={answer.id}
                        style={{ animationDelay: `${index * 90}ms` }}
                        className="m3-stagger-enter m3-card flex flex-col gap-4 overflow-hidden p-5 sm:p-6"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`m3-medallion m3-medallion-${kind.shape} !h-11 !w-11 ${tone.medallion}`}>
                            <MaterialSymbol name={kind.icon} filled size={22} />
                          </div>
                          <p className="m3-label-large pt-2 text-[var(--md-sys-color-on-surface-variant)]">{question.instructions}</p>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <p className={`m3-display-small break-words ${tone.ink}`} data-testid="verdict">
                            {verdict}
                          </p>
                          <div
                            className="m3-gauge"
                            style={{ '--p': answer.confidence, '--gauge-color': automatic ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-tertiary)' } as CSSProperties}
                          >
                            <span className="m3-label-large font-bold tabular-nums">{percentOf(answer.confidence)}%</span>
                          </div>
                        </div>

                        {answer.type === 'score' && (
                          <div aria-hidden="true" className="relative flex h-8 items-center justify-between px-3">
                            <div className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--md-sys-color-surface-container-highest)]" />
                            {options.map((label, i) => (
                              <span key={`${label}-${i}`} className={`m3-scale-dot relative ${i <= Math.round(answer.score ?? 0) ? 'is-on' : ''}`} />
                            ))}
                            <span className="m3-scale-marker" style={{ '--p': (answer.score ?? 0) / Math.max(1, options.length - 1) } as CSSProperties} />
                          </div>
                        )}

                        <ul className="flex flex-col gap-2" aria-label={j.probabilities}>
                          {options.map((label, i) => (
                            <li key={`${label}-${i}`} className="flex items-center gap-3 m3-body-medium">
                              <span className={`w-28 shrink-0 truncate sm:w-32 ${i === topIndex ? 'font-bold' : ''}`}>{label}</span>
                              <div className="m3-bar flex-1">
                                <div
                                  className={`m3-bar-fill ${i === topIndex ? 'is-top' : ''}`}
                                  style={{ '--p': answer.probabilities[i] ?? 0, '--delay': `${i * 70 + 150}ms` } as CSSProperties}
                                />
                              </div>
                              <span className="w-12 text-right tabular-nums">{percentOf(answer.probabilities[i] ?? 0)}%</span>
                            </li>
                          ))}
                        </ul>

                        <p className="flex flex-wrap items-center gap-2 m3-body-medium">
                          <span>{format_(j.confidence, { percent: percentOf(answer.confidence) })}</span>
                          <span
                            className={`m3-gate inline-flex items-center gap-1.5 px-3.5 py-1.5 m3-label-large font-bold ${
                              automatic
                                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                                : 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]'
                            }`}
                          >
                            <MaterialSymbol name={automatic ? 'bolt' : 'person'} filled size={16} />
                            {automatic ? j.act : j.review}
                          </span>
                        </p>
                      </li>
                    );
                  })}
                </ul>
                <p className="m3-body-medium flex items-start gap-2 text-[var(--md-sys-color-on-surface-variant)]">
                  <MaterialSymbol name="info" size={18} className="mt-0.5 shrink-0" />
                  <span>{j.caveat}</span>
                </p>
              </section>
            )}
          </form>
        )}
      </section>
    </div>
  );
}

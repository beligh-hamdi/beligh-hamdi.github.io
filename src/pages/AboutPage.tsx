import { Link } from 'react-router-dom';
import { getAbout, monthsBetween } from '../data/core/about';
import { RESUME } from '../data/core/resume';
import { useI18n } from '../shared/hooks/useI18n';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { CloverShape, CookieShape, SoftBurstShape } from '../shared/components/ExpressiveShapes';
import { MaterialSymbol } from '../shared/components/MaterialSymbol';
import { BrandIcon } from '../shared/components/BrandIcon';
import { TONES } from '../shared/components/tones';

/** Month and year in the visitor's language, e.g. "Dec 2022" / "déc. 2022". */
function formatMonth(value: string, language: string): string {
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric' }).format(new Date(year, month - 1, 15));
}

export function AboutPage() {
  const { t, format, language, profile } = useI18n();
  useDocumentTitle(t.nav.about);
  const a = t.about;
  const about = getAbout(language);
  const nowMonth = new Date().toISOString().slice(0, 7);

  /** "3 yrs 9 mos" in the visitor's language. */
  const duration = (start: string, end: string | null) => {
    const total = monthsBetween(start, end ?? nowMonth);
    const years = Math.floor(total / 12);
    const months = total % 12;
    const parts: string[] = [];
    if (years) parts.push(format(years === 1 ? a.yearOne : a.yearMany, { count: years }));
    if (months) parts.push(format(months === 1 ? a.monthOne : a.monthMany, { count: months }));
    return parts.join(' ');
  };

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 lg:p-14 m3-stagger-enter">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[color-mix(in_srgb,var(--md-sys-color-primary-container)_55%,transparent)] via-transparent to-[color-mix(in_srgb,var(--md-sys-color-tertiary-container)_60%,transparent)]" />
        <SoftBurstShape className="m3-float pointer-events-none absolute -right-20 -top-24 h-72 w-72 text-[var(--md-sys-color-tertiary-container)] opacity-70" />
        <CloverShape className="m3-float pointer-events-none absolute -bottom-24 -left-14 h-60 w-60 text-[var(--md-sys-color-primary-container)] opacity-60 [animation-delay:-4s]" />
        <CookieShape className="m3-spin-slow pointer-events-none absolute right-[30%] bottom-6 hidden h-20 w-20 text-[var(--md-sys-color-secondary-container)] opacity-80 lg:block" />

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex max-w-3xl flex-col gap-5">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-3.5 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-primary)]">
              <MaterialSymbol name="person" filled size={16} className="m3-icon-bounce" />
              <span>{a.badge}</span>
            </span>
            <h1 className="m3-display-large text-[var(--md-sys-color-on-surface)]">{a.title}</h1>
            <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">{about.summary}</p>
            <div className="flex flex-wrap gap-3">
              <a href={RESUME.markdownUrl} target="_blank" rel="noreferrer" className="m3-btn-filled">
                <MaterialSymbol name="description" filled size={19} />
                <span>{a.resumeMarkdown}</span>
                <span className="sr-only">{t.a11y.opensInNewTab}</span>
              </a>
              <Link to="/contact" className="m3-btn-tonal">
                <MaterialSymbol name="mail" filled size={19} />
                <span>{t.home.getInTouch}</span>
              </Link>
              <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="m3-btn-outlined">
                <BrandIcon brand="linkedin" size={18} />
                <span>LinkedIn</span>
                <span className="sr-only">{t.a11y.opensInNewTab}</span>
              </a>
            </div>
          </div>

          <ul className="grid grid-cols-3 gap-3 lg:grid-cols-1">
            {about.highlights.map((item, index) => {
              const tone = TONES[(['primary', 'tertiary', 'secondary'] as const)[index % 3]];
              return (
                <li
                  key={item.label}
                  style={{ animationDelay: `${index * 80}ms` }}
                  className={`m3-pop-in m3-tool-card flex flex-col items-center gap-0.5 rounded-[var(--m3-shape-lg)] px-4 py-4 text-center ${tone.card}`}
                >
                  <MaterialSymbol name={item.icon} filled size={24} className="m3-icon-bounce" />
                  <span className="m3-headline-small font-bold">{item.value}</span>
                  <span className="m3-label-medium opacity-85">{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="about-competencies" className="m3-reveal flex flex-col gap-6">
        <div>
          <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-primary)]">
            <MaterialSymbol name="stars" filled size={16} className="m3-icon-bounce" />
            {a.competenciesEyebrow}
          </span>
          <h2 id="about-competencies" className="m3-headline-large mt-1">{a.competenciesTitle}</h2>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {about.competencies.map((item, index) => {
            const tone = TONES[item.tone];
            return (
              <li
                key={item.id}
                style={{ animationDelay: `${index * 55}ms` }}
                className={`m3-tool-card m3-stagger-enter flex flex-col gap-4 rounded-[var(--m3-shape-xl)] p-6 ${tone.card}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`m3-medallion m3-medallion-${item.shape} !h-12 !w-12 shrink-0 shadow-sm ${tone.medallion}`}>
                    <MaterialSymbol name={item.icon} filled size={24} className="m3-icon-bounce" />
                  </span>
                  <h3 className="m3-title-medium font-semibold">{item.title}</h3>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {item.skills.map((skill) => (
                    <li key={skill} className="rounded-full bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-1 m3-label-medium text-[var(--md-sys-color-on-surface)]">
                      {skill}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="about-timeline" className="m3-reveal flex flex-col gap-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-secondary)]">
              <MaterialSymbol name="timeline" filled size={16} className="m3-icon-bounce" />
              {a.timelineEyebrow}
            </span>
            <h2 id="about-timeline" className="m3-headline-large mt-1">{a.timelineTitle}</h2>
          </div>
          <p className="m3-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">{a.timelineSubtitle}</p>
        </div>

        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute bottom-4 left-6 top-4 w-1 rounded-full bg-gradient-to-b from-[var(--md-sys-color-primary)] via-[var(--md-sys-color-tertiary)] to-[var(--md-sys-color-secondary-container)]"
          />
        <ol className="relative flex flex-col gap-6 pl-0">
          {about.jobs.map((job, index) => {
            const tone = TONES[job.tone];
            const current = job.end === null;
            return (
              <li
                key={job.id}
                style={{ animationDelay: `${index * 70}ms` }}
                className="m3-stagger-enter relative grid grid-cols-[48px_minmax(0,1fr)] gap-4 sm:gap-6"
              >
                <span className={`m3-medallion m3-medallion-${job.shape} relative z-10 !h-12 !w-12 shrink-0 shadow-md ring-4 ring-[var(--md-sys-color-surface)] ${tone.medallion}`}>
                  <MaterialSymbol name={job.icon} filled size={24} className={current ? 'm3-icon-bounce' : ''} />
                </span>
                <article
                  className={`flex flex-col gap-4 rounded-[var(--m3-shape-xl)] p-5 sm:p-6 ${current ? tone.card : 'm3-card'}`}
                >
                  <header className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 m3-label-medium font-semibold ${current ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)]' : 'bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface-variant)]'}`}>
                        <MaterialSymbol name="calendar_month" size={16} />
                        <time dateTime={job.start}>{formatMonth(job.start, language)}</time>
                        <span aria-hidden="true">–</span>
                        {job.end ? <time dateTime={job.end}>{formatMonth(job.end, language)}</time> : <span>{a.present}</span>}
                      </span>
                      <span className="m3-label-medium opacity-75">{duration(job.start, job.end)}</span>
                      {current && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary)] px-3 py-1 m3-label-medium font-bold text-[var(--md-sys-color-on-primary)]">
                          <MaterialSymbol name="bolt" filled size={14} />
                          {a.currentRole}
                        </span>
                      )}
                    </div>
                    <h3 className="m3-title-large font-semibold">{job.role}</h3>
                    <p className="m3-body-medium flex flex-wrap items-center gap-x-3 gap-y-1 opacity-85">
                      <span className="inline-flex items-center gap-1.5">
                        <MaterialSymbol name="apartment" size={16} />
                        {job.company}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MaterialSymbol name="location_on" size={16} />
                        {job.location}
                      </span>
                    </p>
                  </header>
                  <ul className="flex flex-col gap-2">
                    {job.bullets.map((bullet) => (
                      <li key={bullet} className="m3-body-medium flex gap-2.5">
                        <MaterialSymbol name="check_circle" filled size={18} className="mt-0.5 shrink-0 text-[var(--md-sys-color-primary)]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-col gap-2">
                    <span className="m3-label-medium inline-flex items-center gap-1.5 opacity-75">
                      <MaterialSymbol name="deployed_code" size={16} />
                      {a.stackLabel}
                    </span>
                    <ul className="flex flex-wrap gap-1.5">
                      {job.stack.map((item) => (
                        <li key={item} className="rounded-full bg-[var(--md-sys-color-surface-container)] px-3 py-1 m3-label-medium text-[var(--md-sys-color-on-surface)]">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
        </div>
      </section>

      <section aria-labelledby="about-earlier" className="m3-reveal flex flex-col gap-6">
        <div>
          <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-tertiary)]">
            <MaterialSymbol name="history" filled size={16} className="m3-icon-bounce" />
            {a.earlierEyebrow}
          </span>
          <h2 id="about-earlier" className="m3-headline-large mt-1">{a.earlierTitle}</h2>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {about.earlier.map((role, index) => {
            const tone = TONES[role.tone];
            return (
              <li
                key={role.id}
                style={{ animationDelay: `${index * 60}ms` }}
                className="m3-card m3-card-interactive m3-stagger-enter flex gap-4 p-5"
              >
                <span className={`m3-medallion m3-medallion-${role.shape} !h-12 !w-12 shrink-0 shadow-sm ${tone.medallion}`}>
                  <MaterialSymbol name={role.icon} filled size={24} />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="m3-title-medium font-semibold">{role.role}</h3>
                  <p className="m3-label-large text-[var(--md-sys-color-primary)]">
                    {role.company} · {role.location}
                  </p>
                  <p className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                    {formatMonth(role.start, language)} – {formatMonth(role.end, language)}
                  </p>
                  <p className="m3-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">{role.summary}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="about-education" className="m3-reveal flex flex-col gap-4">
          <h2 id="about-education" className="m3-headline-medium flex items-center gap-2">
            <MaterialSymbol name="school" filled size={28} className="text-[var(--md-sys-color-primary)]" />
            {a.educationTitle}
          </h2>
          <ul className="flex flex-col gap-3">
            {about.education.map((item) => {
              const tone = TONES[item.tone];
              return (
                <li key={item.id} className={`m3-tool-card flex gap-4 rounded-[var(--m3-shape-xl)] p-5 ${tone.card}`}>
                  <span className={`m3-medallion m3-medallion-${item.shape} !h-12 !w-12 shrink-0 shadow-sm ${tone.medallion}`}>
                    <MaterialSymbol name={item.icon} filled size={24} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="m3-title-medium font-semibold">{item.title}</h3>
                    <p className="m3-body-medium opacity-90">{item.school}</p>
                    <p className="m3-label-medium mt-1 inline-flex items-center gap-1.5 opacity-75">
                      <MaterialSymbol name="location_on" size={14} />
                      {item.location} · <time dateTime={item.end}>{formatMonth(item.end, language)}</time>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="about-languages" className="m3-reveal flex flex-col gap-4">
          <h2 id="about-languages" className="m3-headline-medium flex items-center gap-2">
            <MaterialSymbol name="translate" filled size={28} className="text-[var(--md-sys-color-secondary)]" />
            {a.languagesTitle}
          </h2>
          <ul className="flex flex-col gap-3">
            {about.languages.map((item) => {
              const tone = TONES[item.tone];
              return (
                <li key={item.id} className="m3-card flex flex-col gap-3 p-5">
                  <div className="flex items-center gap-4">
                    <span className={`m3-medallion m3-medallion-${item.shape} !h-12 !w-12 shrink-0 shadow-sm ${tone.medallion}`}>
                      <MaterialSymbol name={item.icon} filled size={24} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="m3-title-medium font-semibold">{item.name}</h3>
                      <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)]">{item.levelLabel}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="m3-reveal relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[var(--md-sys-color-primary-container)] via-[var(--md-sys-color-secondary-container)] to-[var(--md-sys-color-tertiary-container)] p-8 sm:p-12">
        <CloverShape className="m3-float pointer-events-none absolute -right-12 -top-12 h-56 w-56 text-[var(--md-sys-color-on-primary-container)] opacity-10" />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="m3-label-medium inline-flex items-center gap-1.5 uppercase tracking-widest text-[var(--md-sys-color-on-primary-container)] opacity-85">
              <MaterialSymbol name="handshake" filled size={16} className="m3-icon-bounce" />
              {a.ctaEyebrow}
            </span>
            <h2 className="m3-display-small mt-2 text-[var(--md-sys-color-on-primary-container)]">{a.ctaTitle}</h2>
          </div>
          <Link to="/contact" className="m3-btn-filled group !min-h-[56px] !px-8 shrink-0">
            <MaterialSymbol name="mail" filled size={20} />
            <span>{a.ctaButton}</span>
            <MaterialSymbol name="arrow_forward" size={19} className="m3-arrow-glide" />
          </Link>
        </div>
      </section>
    </div>
  );
}

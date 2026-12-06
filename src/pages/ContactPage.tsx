import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_TOPIC_IDS, type ContactTopicId } from '../data/navigation';
import { useAppDispatch } from '../store/hooks';
import { showSnackbar } from '../store/slices/uiSlice';
import { useI18n } from '../hooks/useI18n';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { CloverShape, SoftBurstShape } from '../components/ExpressiveShapes';
import { MaterialSymbol } from '../components/MaterialSymbol';

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactPage() {
  const dispatch = useAppDispatch();
  const { t, format, profile } = useI18n();
  useDocumentTitle(t.nav.contact);
  const [topicId, setTopicId] = useState<ContactTopicId>(CONTACT_TOPIC_IDS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedTopicLabel = t.contact.topics[topicId];

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      dispatch(showSnackbar(format(t.contact.emailCopied, { email: profile.email }), 'content_copy'));
    } catch {
      dispatch(showSnackbar(profile.email, 'mail'));
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = t.contact.nameError;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = t.contact.emailError;
    }
    if (!message.trim() || message.trim().length < 10) {
      next.message = t.contact.messageError;
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      dispatch(
        showSnackbar(
          format(t.contact.preparedSnackbar, { firstName: profile.firstName }),
          'check_circle',
        ),
      );
    }, 900);
  };

  const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent(
    subject.trim() || `[${selectedTopicLabel}] ${name.trim()}`,
  )}&body=${encodeURIComponent(
    `Hi ${profile.firstName},\n\n${message.trim()}\n\n— ${name.trim()} (${email.trim()})`,
  )}`;

  const handleReset = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setErrors({});
  };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 m3-stagger-enter">
        <CloverShape className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 text-[var(--md-sys-color-tertiary-container)] opacity-55" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] px-3.5 py-1 m3-label-medium font-bold">
            <MaterialSymbol name="waving_hand" filled size={16} />
            <span>{format(t.contact.badge, { firstName: profile.firstName })}</span>
          </span>
          <h1 className="m3-display-medium mt-3 text-[var(--md-sys-color-on-surface)]">
            {t.contact.title}
          </h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
            {t.contact.subtitle}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="m3-card p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <div className="m3-medallion m3-medallion-squircle bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                <MaterialSymbol name="mail" filled size={25} />
              </div>
              <div className="min-w-0">
                <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {t.contact.directEmail}
                </span>
                <p className="m3-title-medium text-[var(--md-sys-color-on-surface)] truncate">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="m3-btn-tonal flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="content_copy" size={18} />
                <span>{t.contact.copyEmail}</span>
              </button>
              <a
                href={`mailto:${profile.email}`}
                className="m3-btn-outlined flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="open_in_new" size={18} />
                <span>{t.contact.emailApp}</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="m3-card-tonal p-5 flex items-center gap-3.5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)]">
                <MaterialSymbol name="schedule" filled size={22} />
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {profile.responseTime}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  {profile.timezone}
                </p>
              </div>
            </div>

            <div className="m3-card-tonal p-5 flex items-center gap-3.5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-tertiary)]">
                <MaterialSymbol name="public" filled size={22} />
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {profile.location}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  {t.contact.remoteAvailability}
                </p>
              </div>
            </div>
          </div>

          <div className="m3-card p-6 flex flex-col gap-3">
            <h2 className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
              {t.contact.elsewhere}
            </h2>
            <div className="flex flex-col gap-2">
              {profile.socials.map((social) => {
                const isInternal = social.url.startsWith('/');
                const content = (
                  <>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-primary)] transition-transform duration-300 group-hover:scale-110">
                      <MaterialSymbol name={social.icon} filled size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                          {social.label}
                        </span>
                        <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)] truncate">
                          {social.handle}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] truncate">
                        {social.description}
                      </p>
                    </div>
                    <MaterialSymbol
                      name={isInternal ? 'arrow_forward' : 'north_east'}
                      size={18}
                      className="text-[var(--md-sys-color-on-surface-variant)] m3-arrow-glide"
                    />
                  </>
                );

                return isInternal ? (
                  <Link
                    key={social.id}
                    to={social.url}
                    className="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
                  >
                    {content}
                  </Link>
                ) : (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-3.5 rounded-[16px] p-2.5 transition-colors hover:bg-[var(--md-sys-color-surface-container-low)]"
                  >
                    {content}
                  </a>
                );
              })}
            </div>
          </div>
        </aside>

        <section
          aria-labelledby="contact-form-heading"
          className="lg:col-span-7 m3-card p-6 sm:p-9 relative overflow-hidden"
        >
          {submitted ? (
            <div className="py-8 flex flex-col items-center text-center gap-5 m3-stagger-enter">
              <div className="relative flex h-24 w-24 items-center justify-center text-[var(--md-sys-color-primary-container)]">
                <SoftBurstShape className="absolute inset-0 h-full w-full" />
                <MaterialSymbol
                  name="mark_email_read"
                  filled
                  size={40}
                  className="relative text-[var(--md-sys-color-on-primary-container)]"
                />
              </div>
              <div className="max-w-md flex flex-col gap-2">
                <h2 className="m3-headline-medium text-[var(--md-sys-color-on-surface)]">
                  {format(t.contact.thanksTitle, { name: name.trim() })}
                </h2>
                <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">
                  {format(t.contact.thanksBody, { topic: selectedTopicLabel })}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a href={mailtoHref} className="m3-btn-filled group">
                  <MaterialSymbol name="send" filled size={19} />
                  <span>{t.contact.openMailClient}</span>
                </a>
                <button type="button" onClick={handleReset} className="m3-btn-tonal">
                  <MaterialSymbol name="edit" size={18} />
                  <span>{t.contact.writeAnother}</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
              <div>
                <h2
                  id="contact-form-heading"
                  className="m3-headline-small text-[var(--md-sys-color-on-surface)]"
                >
                  {t.contact.formTitle}
                </h2>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] mt-1">
                  {t.contact.formSubtitle}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <span className="m3-label-large text-[var(--md-sys-color-on-surface)]">
                  {t.contact.topicLabel}
                </span>
                <div
                  role="group"
                  aria-label={t.contact.topicAriaLabel}
                  className="flex flex-wrap gap-2"
                >
                  {CONTACT_TOPIC_IDS.map((id) => {
                    const isSelected = topicId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setTopicId(id)}
                        className={`m3-chip ${isSelected ? 'is-active' : ''}`}
                      >
                        {isSelected && <MaterialSymbol name="check" filled size={17} />}
                        <span>{t.contact.topics[id]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                  >
                    {t.contact.nameLabel}
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder={t.contact.namePlaceholder}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className={`m3-input ${errors.name ? 'is-error' : ''}`}
                  />
                  {errors.name && (
                    <span
                      id="contact-name-error"
                      className="m3-label-medium text-[var(--md-sys-color-error)] flex items-center gap-1"
                    >
                      <MaterialSymbol name="error" filled size={15} />
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                  >
                    {t.contact.emailLabel}
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder={t.contact.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className={`m3-input ${errors.email ? 'is-error' : ''}`}
                  />
                  {errors.email && (
                    <span
                      id="contact-email-error"
                      className="m3-label-medium text-[var(--md-sys-color-error)] flex items-center gap-1"
                    >
                      <MaterialSymbol name="error" filled size={15} />
                      {errors.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-subject"
                  className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                >
                  {t.contact.subjectLabel}{' '}
                  <span className="font-normal text-[var(--md-sys-color-on-surface-variant)]">
                    {t.contact.optional}
                  </span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.contact.subjectPlaceholder}
                  className="m3-input"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                >
                  {t.contact.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder={t.contact.messagePlaceholder}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  className={`m3-input resize-y min-h-[140px] ${errors.message ? 'is-error' : ''}`}
                />
                {errors.message && (
                  <span
                    id="contact-message-error"
                    className="m3-label-medium text-[var(--md-sys-color-error)] flex items-center gap-1"
                  >
                    <MaterialSymbol name="error" filled size={15} />
                    {errors.message}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {t.contact.noSpam}
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="m3-btn-filled min-w-[190px] disabled:opacity-75"
                >
                  {submitting ? (
                    <>
                      <span className="m3-expressive-loader" aria-hidden="true" />
                      <span>{t.contact.preparing}</span>
                    </>
                  ) : (
                    <>
                      <span>{t.contact.sendMessage}</span>
                      <MaterialSymbol name="send" filled size={18} className="m3-arrow-glide" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

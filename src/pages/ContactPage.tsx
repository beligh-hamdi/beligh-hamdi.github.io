import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PROFILE } from '../data/profile';
import { useSnackbar } from '../context/SnackbarContext';
import { CloverShape, SoftBurstShape } from '../components/ExpressiveShapes';
import { MaterialSymbol } from '../components/MaterialSymbol';

const CONTACT_TOPICS = [
  'Project Inquiry',
  'Engineering Chat',
  'Writing / Speaking',
  'Say Hello',
] as const;

type ContactTopic = (typeof CONTACT_TOPICS)[number];

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactPage() {
  const { showSnackbar } = useSnackbar();
  const [topic, setTopic] = useState<ContactTopic>('Project Inquiry');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      showSnackbar(`Copied ${PROFILE.email} to clipboard`, 'content_copy');
    } catch {
      showSnackbar(`Email: ${PROFILE.email}`, 'mail');
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = 'Please enter your name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!message.trim() || message.trim().length < 10) {
      next.message = 'Please share a bit more detail (at least 10 characters).';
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
      showSnackbar(`Message prepared for ${PROFILE.firstName}!`, 'check_circle');
    }, 900);
  };

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    subject.trim() || `[${topic}] Hello from ${name.trim() || 'Website Visitor'}`,
  )}&body=${encodeURIComponent(
    `Hi ${PROFILE.firstName},\n\n${message.trim()}\n\n— ${name.trim()} (${email.trim()})`,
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
      {/* ================================================================
          1. Contact Header Surface
          ================================================================ */}
      <section className="m3-surface-hero relative overflow-hidden p-6 sm:p-10 m3-stagger-enter">
        <CloverShape className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 text-[var(--md-sys-color-tertiary-container)] opacity-55" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)] px-3.5 py-1 m3-label-medium font-bold">
            <MaterialSymbol name="waving_hand" filled size={16} />
            <span>Contact {PROFILE.firstName}</span>
          </span>
          <h1 className="m3-display-medium mt-3 text-[var(--md-sys-color-on-surface)]">
            Let&apos;s build something thoughtful together.
          </h1>
          <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)] mt-2.5">
            Whether you&apos;re exploring a product collaboration, architecture review, or just
            want to connect about design systems and React—drop a note below.
          </p>
        </div>
      </section>

      {/* ================================================================
          2. Adaptive Two-Pane Contact Grid
          ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Direct Channels & Availability */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          {/* Direct Email Card */}
          <div className="m3-card p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <div className="m3-medallion m3-medallion-squircle bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                <MaterialSymbol name="mail" filled size={25} />
              </div>
              <div className="min-w-0">
                <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  Direct Email
                </span>
                <p className="m3-title-medium text-[var(--md-sys-color-on-surface)] truncate">
                  {PROFILE.email}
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
                <span>Copy Email</span>
              </button>
              <a
                href={`mailto:${PROFILE.email}`}
                className="m3-btn-outlined flex-1 !min-h-[44px]"
              >
                <MaterialSymbol name="open_in_new" size={18} />
                <span>Email App</span>
              </a>
            </div>
          </div>

          {/* Availability & Response Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="m3-card-tonal p-5 flex items-center gap-3.5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)]">
                <MaterialSymbol name="schedule" filled size={22} />
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {PROFILE.responseTime}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  {PROFILE.timezone}
                </p>
              </div>
            </div>

            <div className="m3-card-tonal p-5 flex items-center gap-3.5">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-tertiary)]">
                <MaterialSymbol name="public" filled size={22} />
              </span>
              <div>
                <p className="m3-title-small text-[var(--md-sys-color-on-surface)]">
                  {PROFILE.location}
                </p>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] text-xs">
                  Available for remote &amp; hybrid teams
                </p>
              </div>
            </div>
          </div>

          {/* Social Links */}
          <div className="m3-card p-6 flex flex-col gap-3">
            <h2 className="m3-title-medium text-[var(--md-sys-color-on-surface)]">
              Elsewhere on the web
            </h2>
            <div className="flex flex-col gap-2">
              {PROFILE.socials.map((social) => {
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

        {/* Right Pane: Expressive Contact Form */}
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
                  Thanks, {name.trim()}!
                </h2>
                <p className="m3-body-large text-[var(--md-sys-color-on-surface-variant)]">
                  Your <strong className="text-[var(--md-sys-color-on-surface)]">{topic}</strong>{' '}
                  note is ready. Since this is a static GitHub Pages site, you can launch your mail
                  client with your message pre-filled, or send another note anytime.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a href={mailtoHref} className="m3-btn-filled group">
                  <MaterialSymbol name="send" filled size={19} />
                  <span>Open in Mail Client</span>
                </a>
                <button type="button" onClick={handleReset} className="m3-btn-tonal">
                  <MaterialSymbol name="edit" size={18} />
                  <span>Write Another Message</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
              <div>
                <h2 id="contact-form-heading" className="m3-headline-small text-[var(--md-sys-color-on-surface)]">
                  Send a message
                </h2>
                <p className="m3-body-medium text-[var(--md-sys-color-on-surface-variant)] mt-1">
                  Pick a topic and tell me what you&apos;re working on.
                </p>
              </div>

              {/* Shape-Morphing Topic Filter Chips */}
              <div className="flex flex-col gap-2">
                <span className="m3-label-large text-[var(--md-sys-color-on-surface)]">Topic</span>
                <div role="group" aria-label="Message topic" className="flex flex-wrap gap-2">
                  {CONTACT_TOPICS.map((item) => {
                    const isSelected = topic === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setTopic(item)}
                        className={`m3-chip ${isSelected ? 'is-active' : ''}`}
                      >
                        {isSelected && <MaterialSymbol name="check" filled size={17} />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                  >
                    Your Name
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
                    placeholder="Alex Rivera"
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
                    Email Address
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
                    placeholder="alex@company.com"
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

              {/* Optional Subject */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-subject"
                  className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                >
                  Subject{' '}
                  <span className="font-normal text-[var(--md-sys-color-on-surface-variant)]">
                    (optional)
                  </span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Design system collaboration or engineering question"
                  className="m3-input"
                />
              </div>

              {/* Message */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="m3-label-large text-[var(--md-sys-color-on-surface)]"
                >
                  Message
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
                  placeholder="Tell me a little about your project, timeline, or question..."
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

              {/* Submit Action with M3 Expressive Morphing Loader */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <span className="m3-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  No spam, ever. Just a direct human reply.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="m3-btn-filled min-w-[190px] disabled:opacity-75"
                >
                  {submitting ? (
                    <>
                      <span className="m3-expressive-loader" aria-hidden="true" />
                      <span>Preparing...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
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

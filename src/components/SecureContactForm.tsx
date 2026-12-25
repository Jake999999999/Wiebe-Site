import { AlertCircle, Check, CheckCircle2, Copy, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { CONTACT_TOPICS } from '../data/archiveData';
import { IS_STATIC_PAGES_BUILD } from '../utils/assetUrl';

interface FieldErrors {
  name?: string;
  email?: string;
  topic?: string;
  subject?: string;
  message?: string;
}

interface SubmissionReceipt {
  referenceId: string;
  receivedAt: string;
  topic: string;
  summary: string;
  deliveredViaEmail: boolean;
  copiedText?: string;
}

interface SecureContactFormProps {
  preselectedTopic?: string | null;
}

const MAX_MESSAGE_LENGTH = 3000;

const RAW_FORMSPREE_ENDPOINT = (import.meta.env.VITE_FORMSPREE_ENDPOINT || '').trim();
const VALIDATED_FORMSPREE_ENDPOINT = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9_-]{4,32}$/.test(
  RAW_FORMSPREE_ENDPOINT,
)
  ? RAW_FORMSPREE_ENDPOINT
  : '';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function SecureContactForm({ preselectedTopic }: SecureContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(CONTACT_TOPICS[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  // Hidden honeypot field left blank by human visitors.
  const [website, setWebsite] = useState('');

  useEffect(() => {
    if (
      preselectedTopic &&
      CONTACT_TOPICS.includes(preselectedTopic as (typeof CONTACT_TOPICS)[number])
    ) {
      setTopic(preselectedTopic);
    }
  }, [preselectedTopic]);

  const [staticHostMode, setStaticHostMode] = useState<boolean>(IS_STATIC_PAGES_BUILD);
  const [securityToken, setSecurityToken] = useState<string>('');
  const [emailDeliveryActive, setEmailDeliveryActive] = useState<boolean | null>(
    IS_STATIC_PAGES_BUILD ? Boolean(VALIDATED_FORMSPREE_ENDPOINT) : null,
  );
  const [tokenLoading, setTokenLoading] = useState<boolean>(!IS_STATIC_PAGES_BUILD);
  const [tokenError, setTokenError] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copiedAgain, setCopiedAgain] = useState<boolean>(false);

  const retryTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const fetchSecurityToken = useCallback(async (allowRetry = true) => {
    if (IS_STATIC_PAGES_BUILD) {
      setStaticHostMode(true);
      setEmailDeliveryActive(Boolean(VALIDATED_FORMSPREE_ENDPOINT));
      setTokenLoading(false);
      setTokenError('');
      return;
    }

    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setTokenLoading(true);
    setTokenError('');
    try {
      const response = await fetch('/api/contact/token', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      const contentType = response.headers.get('content-type') || '';
      if (response.status === 404 || (response.ok && !contentType.includes('json'))) {
        // Running on static hosting (e.g. GitHub Pages) without the Node Express backend
        if (!mountedRef.current) return;
        setStaticHostMode(true);
        setEmailDeliveryActive(Boolean(VALIDATED_FORMSPREE_ENDPOINT));
        setTokenLoading(false);
        return;
      }
      if (!response.ok) {
        throw new Error('Could not initialize secure session.');
      }
      const data = (await response.json()) as {
        ok?: boolean;
        token?: string;
        emailDeliveryActive?: boolean;
      };
      if (!data.ok || !data.token) {
        throw new Error('Invalid security token response.');
      }
      if (!mountedRef.current) return;
      setStaticHostMode(false);
      setSecurityToken(data.token);
      setEmailDeliveryActive(Boolean(data.emailDeliveryActive));
      setTokenLoading(false);
    } catch {
      if (!mountedRef.current) return;
      if (allowRetry) {
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          if (mountedRef.current) {
            void fetchSecurityToken(false);
          }
        }, 650);
        return;
      }
      setTokenError('Unable to reach the contact endpoint automatically. Please click Retry.');
      setTokenLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchSecurityToken(true);
    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [fetchSecurityToken]);

  const validateClientSide = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      errors.name = 'Please enter your name (2 to 80 characters).';
    }
    if (
      !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(trimmedEmail) ||
      trimmedEmail.length > 120
    ) {
      errors.email = 'Please provide a valid email address.';
    }
    if (!CONTACT_TOPICS.includes(topic as (typeof CONTACT_TOPICS)[number])) {
      errors.topic = 'Please select a topic from the list.';
    }
    if (trimmedSubject.length < 3 || trimmedSubject.length > 140) {
      errors.subject = 'Please enter a concise subject (3 to 140 characters).';
    }
    if (trimmedMessage.length < 15 || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      errors.message = 'Please write between 15 and 3,000 characters.';
    }
    return errors;
  };

  const focusFirstErrorField = (errors: FieldErrors) => {
    const order: (keyof FieldErrors)[] = ['name', 'email', 'topic', 'subject', 'message'];
    for (const key of order) {
      if (errors[key]) {
        document.getElementById(`contact-${key}`)?.focus();
        return;
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError('');

    const clientErrors = validateClientSide();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setFormError('Please correct the highlighted fields below.');
      focusFirstErrorField(clientErrors);
      return;
    }

    // Static GitHub Pages hosting path (optional Formspree OR clean formatted inquiry copy)
    if (staticHostMode) {
      if (website.trim().length > 0) {
        // Silently ignore automated bot honeypot submissions
        setReceipt({
          referenceId: 'WFA-STATIC',
          receivedAt: new Date().toISOString(),
          topic,
          summary: 'Your message has been processed.',
          deliveredViaEmail: false,
        });
        return;
      }

      if (VALIDATED_FORMSPREE_ENDPOINT) {
        setFieldErrors({});
        setIsSubmitting(true);
        try {
          const response = await fetch(VALIDATED_FORMSPREE_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              name: name.trim(),
              email: email.trim(),
              topic,
              subject: subject.trim(),
              message: message.trim(),
              _gotcha: website,
            }),
          });
          if (!mountedRef.current) return;
          if (!response.ok) {
            setFormError('Could not deliver your message via Formspree. Please try again shortly.');
            return;
          }
          setReceipt({
            referenceId: `WFA-${Date.now().toString(36).toUpperCase().slice(-6)}`,
            receivedAt: new Date().toISOString(),
            topic,
            summary:
              'Your inquiry has been delivered directly to the Wiebe Family Archive mailbox.',
            deliveredViaEmail: true,
          });
          setName('');
          setEmail('');
          setSubject('');
          setMessage('');
          setWebsite('');
        } catch {
          if (mountedRef.current) {
            setFormError('A network error occurred while sending your message. Please try again.');
          }
        } finally {
          if (mountedRef.current) {
            setIsSubmitting(false);
          }
        }
        return;
      }

      // Static archive without Formspree: format cleanly and copy to clipboard
      const formattedNote = [
        'Wiebe Family Archive — Reader Inquiry',
        `Topic: ${topic}`,
        `Subject: ${subject.trim()}`,
        `From: ${name.trim()} <${email.trim()}>`,
        '',
        message.trim(),
      ].join('\n');

      const copiedOk = await copyTextToClipboard(formattedNote);

      setFieldErrors({});
      setReceipt({
        referenceId: `WFA-${Date.now().toString(36).toUpperCase().slice(-6)}`,
        receivedAt: new Date().toISOString(),
        topic,
        summary: copiedOk
          ? 'Your formatted inquiry has been copied to your clipboard. Paste it into your email client (or connect Formspree / Resend in the repository settings for one-click delivery).'
          : 'Your formatted inquiry is ready below. Copy and paste it into your email client.',
        deliveredViaEmail: false,
        copiedText: formattedNote,
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setWebsite('');
      return;
    }

    if (!securityToken) {
      setFormError('Refreshing automatic form protection — please try again in a moment.');
      void fetchSecurityToken(false);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          subject: subject.trim(),
          message: message.trim(),
          website,
          token: securityToken,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: FieldErrors;
        refreshToken?: boolean;
        referenceId?: string;
        receivedAt?: string;
        topic?: string;
        summary?: string;
        deliveredViaEmail?: boolean;
      };

      if (!mountedRef.current) return;

      if (!response.ok || !data.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          focusFirstErrorField(data.fieldErrors);
        }
        setFormError(data.error || 'Could not deliver your message. Please try again.');
        if (data.refreshToken) {
          setSecurityToken('');
          void fetchSecurityToken(false);
        }
        return;
      }

      setReceipt({
        referenceId: data.referenceId || 'WFA-RECEIVED',
        receivedAt: data.receivedAt || new Date().toISOString(),
        topic: data.topic || topic,
        summary: data.summary || 'Your message was securely received.',
        deliveredViaEmail: Boolean(data.deliveredViaEmail),
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setWebsite('');
      setSecurityToken('');
    } catch {
      if (mountedRef.current) {
        setFormError('A network error occurred while sending your message. Please try again.');
      }
    } finally {
      if (mountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  const handleSendAnother = () => {
    setReceipt(null);
    setCopiedAgain(false);
    setFormError('');
    setFieldErrors({});
    if (!staticHostMode) {
      void fetchSecurityToken(true);
    }
  };

  const handleCopyReceiptAgain = async () => {
    if (!receipt?.copiedText) return;
    const copied = await copyTextToClipboard(receipt.copiedText);
    if (copied) {
      setCopiedAgain(true);
      window.setTimeout(() => setCopiedAgain(false), 2000);
    }
  };

  const submitDisabled = staticHostMode
    ? isSubmitting
    : isSubmitting || tokenLoading || !securityToken;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-20 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Context & Security Safeguards Summary */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs tracking-wide text-[var(--color-ink-muted)]">
              05. Correspondence
            </p>
            <h2
              id="contact-heading"
              className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-4xl"
            >
              Write to Garth &amp; the Wiebe Family
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--color-ink-muted)]">
              Have a question about Garth&apos;s Hyper-literal Translation (GHT), a biblical study essay,
              or a broken archival link? Use this protected correspondence form instead of exposing raw email
              addresses to automated scrapers.
            </p>

            <div className="mt-8 border-t border-[var(--color-hairline)] pt-6">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
                <ShieldCheck className="h-4 w-4 text-[var(--color-accent-text)]" aria-hidden="true" />
                <span>Automatic Form Protections</span>
              </div>
              <dl className="mt-4 space-y-3 text-sm text-[var(--color-ink-muted)]">
                <div>
                  <dt className="font-medium text-[var(--color-ink)]">No Exposed Email Addresses</dt>
                  <dd className="mt-0.5 leading-relaxed">
                    Raw family email addresses are never published in the page markup, protecting against automated harvesting bots.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[var(--color-ink)]">Automated Spam &amp; Abuse Defense</dt>
                  <dd className="mt-0.5 leading-relaxed">
                    {staticHostMode
                      ? 'Includes client-side validation and an invisible honeypot field, with optional one-click Formspree forwarding.'
                      : 'Protected with a signed session check, an invisible honeypot field, human timing verification, and per-IP rate limiting.'}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[var(--color-ink)]">Clean Input Validation</dt>
                  <dd className="mt-0.5 leading-relaxed">
                    Every field is validated for length, email format, and topic integrity before submission or formatting.
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right Column: Interactive Secure Form or Receipt */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 sm:p-8">
              {receipt ? (
                <div role="status" aria-live="polite" className="space-y-6 py-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="font-serif text-2xl font-medium text-[var(--color-ink)]">
                        {receipt.deliveredViaEmail
                          ? 'Message Emailed Directly'
                          : receipt.copiedText
                            ? 'Formatted Inquiry Ready'
                            : 'Message Validated (Preview Mode)'}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                        {receipt.summary}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-4 border-y border-[var(--color-hairline)] py-5 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-[var(--color-ink-muted)]">Reference Number</dt>
                      <dd className="mt-1 font-mono text-sm font-medium text-[var(--color-ink)] tabular-nums">
                        {receipt.referenceId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--color-ink-muted)]">Topic</dt>
                      <dd className="mt-1 text-sm font-medium text-[var(--color-ink)]">
                        {receipt.topic}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--color-ink-muted)]">Timestamp</dt>
                      <dd className="mt-1 font-mono text-xs text-[var(--color-ink)] tabular-nums">
                        {new Date(receipt.receivedAt).toLocaleString()}
                      </dd>
                    </div>
                  </dl>

                  {receipt.copiedText && (
                    <pre className="max-h-56 overflow-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[var(--color-ink)]">
                      {receipt.copiedText}
                    </pre>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    {receipt.copiedText && (
                      <button
                        type="button"
                        onClick={() => void handleCopyReceiptAgain()}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-bg-hover)] whitespace-nowrap"
                      >
                        {copiedAgain ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{copiedAgain ? 'Copied' : 'Copy Formatted Inquiry'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSendAnother}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-stone-wash)] whitespace-nowrap"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {tokenError && !staticHostMode && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{tokenError}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void fetchSecurityToken(false)}
                        className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4 whitespace-nowrap"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    </div>
                  )}

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Honeypot field: hidden from humans & screen readers */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="contact-website">Leave this field empty</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-[var(--color-ink)]"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        maxLength={80}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (fieldErrors.name) {
                            setFieldErrors((prev) => ({ ...prev, name: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                        placeholder="Jane Doe"
                        className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-[var(--color-paper)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:border-[var(--color-accent-text)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25 ${
                          fieldErrors.name ? 'border-red-500 dark:border-red-400' : 'border-[var(--color-hairline)]'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p
                          id="contact-name-error"
                          className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-300"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{fieldErrors.name}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-[var(--color-ink)]"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        maxLength={120}
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors((prev) => ({ ...prev, email: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                        placeholder="reader@example.org"
                        className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-[var(--color-paper)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:border-[var(--color-accent-text)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25 ${
                          fieldErrors.email ? 'border-red-500 dark:border-red-400' : 'border-[var(--color-hairline)]'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p
                          id="contact-email-error"
                          className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-300"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{fieldErrors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="block text-sm font-medium text-[var(--color-ink)]"
                      >
                        Inquiry Topic
                      </label>
                      <select
                        id="contact-topic"
                        name="topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="mt-1.5 block min-h-[44px] w-full rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-3.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent-text)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25"
                      >
                        {CONTACT_TOPICS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-sm font-medium text-[var(--color-ink)]"
                      >
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        name="subject"
                        type="text"
                        required
                        maxLength={140}
                        value={subject}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          if (fieldErrors.subject) {
                            setFieldErrors((prev) => ({ ...prev, subject: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.subject)}
                        aria-describedby={fieldErrors.subject ? 'contact-subject-error' : undefined}
                        placeholder="Question regarding Ephesians 2:8–9"
                        className={`mt-1.5 block min-h-[44px] w-full rounded-md border bg-[var(--color-paper)] px-3.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:border-[var(--color-accent-text)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25 ${
                          fieldErrors.subject ? 'border-red-500 dark:border-red-400' : 'border-[var(--color-hairline)]'
                        }`}
                      />
                      {fieldErrors.subject && (
                        <p
                          id="contact-subject-error"
                          className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-300"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{fieldErrors.subject}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="contact-message"
                        className="block text-sm font-medium text-[var(--color-ink)]"
                      >
                        Message
                      </label>
                      <span className="font-mono text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {message.length} / {MAX_MESSAGE_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      required
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (fieldErrors.message) {
                          setFieldErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.message)}
                      aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                      placeholder="Write your note, passage reference, or question here..."
                      className={`mt-1.5 block w-full rounded-md border bg-[var(--color-paper)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-ink)] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:border-[var(--color-accent-text)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-text)]/25 ${
                        fieldErrors.message ? 'border-red-500 dark:border-red-400' : 'border-[var(--color-hairline)]'
                      }`}
                    />
                    {fieldErrors.message && (
                      <p
                        id="contact-message-error"
                        className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700 dark:text-red-300"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{fieldErrors.message}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-[var(--color-hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {staticHostMode
                        ? VALIDATED_FORMSPREE_ENDPOINT
                          ? 'Direct email delivery & spam protection active.'
                          : 'Static archive mode · Formats and copies your inquiry for email.'
                        : tokenLoading
                          ? 'Initializing automatic spam protection...'
                          : tokenError || !securityToken
                            ? 'Contact service unavailable — click Retry above.'
                            : emailDeliveryActive
                              ? 'Direct email delivery & spam protection active.'
                              : 'Spam protection active · Preview mode until live email forwarding is enabled.'}
                    </p>

                    <button
                      type="submit"
                      disabled={submitDisabled}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[var(--color-accent-bg)] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--color-accent-bg-hover)] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-text)]"
                    >
                      {staticHostMode && !VALIDATED_FORMSPREE_ENDPOINT ? (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          <span>Copy Formatted Inquiry</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>{isSubmitting ? 'Sending...' : 'Send Secure Message'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

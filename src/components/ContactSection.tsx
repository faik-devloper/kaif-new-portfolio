import { useEffect, useRef, useState } from 'react';
import {
  Mail,
  Github,
  Linkedin,
  Instagram,
  MessageCircle,
  Send,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { PERSONAL_PROFILE } from '../data/portfolioData';
import { isStaticHostingEnvironment, resolveApiUrl } from '../utils/assetUrl';
import {
  buildMailtoHref,
  validateContactInput,
  type ContactValidationErrors,
} from '../utils/contactValidation';
import { fetchJsonWithFallback } from '../utils/resilientFetch';

type SubmitState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; message: string }
  | { status: 'unconfigured'; message: string; mailtoHref: string }
  | { status: 'error'; message: string; mailtoHref: string };

export function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactValidationErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const submitAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isStaticHostingEnvironment()) {
      setServerConfigured(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    void fetchJsonWithFallback<{ configured?: boolean }>(
      resolveApiUrl('/api/contact/status'),
      {
        method: 'GET',
        signal: controller.signal,
        // Never spam startup retries on background status probe
        maxRetries: 0,
        cacheTtlMs: 60_000,
        rateLimitCooldownMs: 30_000,
        fallbackData: { configured: false },
      },
    ).then((result) => {
      if (!active) return;
      if (result.ok && result.data && typeof result.data.configured === 'boolean') {
        setServerConfigured(result.data.configured);
      } else {
        setServerConfigured(false);
      }
    });

    return () => {
      active = false;
      controller.abort();
      submitAbortRef.current?.abort();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateContactInput({ name, email, message });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    const fallbackHref = buildMailtoHref(PERSONAL_PROFILE.contact.email, {
      name,
      email,
      message,
    });

    if (isStaticHostingEnvironment()) {
      setSubmitState({
        status: 'unconfigured',
        message:
          'Direct server email forwarding requires hosting the Express backend (server.ts) separately and configuring VITE_API_BASE_URL. Use the pre-filled email link below to send your message directly.',
        mailtoHref: fallbackHref,
      });
      return;
    }

    submitAbortRef.current?.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;
    setSubmitState({ status: 'loading' });

    const result = await fetchJsonWithFallback<{
      ok?: boolean;
      code?: string;
      message?: string;
      errors?: ContactValidationErrors;
    }>(resolveApiUrl('/api/contact'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, message }),
      signal: controller.signal,
      maxRetries: 2,
      baseDelayMs: 600,
      maxDelayMs: 4_000,
      rateLimitCooldownMs: 20_000,
    });

    if (controller.signal.aborted) {
      return;
    }

    const data = result.data ?? {};

    if (result.ok && data.ok) {
      setSubmitState({
        status: 'success',
        message: data.message || 'Your message was sent successfully.',
      });
      setName('');
      setEmail('');
      setMessage('');
      return;
    }

    if (data.code === 'VALIDATION_ERROR' && data.errors) {
      setErrors(data.errors);
      setSubmitState({ status: 'idle' });
      return;
    }

    if (data.code === 'EMAIL_NOT_CONFIGURED' || result.status === 503) {
      setSubmitState({
        status: 'unconfigured',
        message:
          data.message ||
          'Direct server email delivery is not configured yet. Use the pre-filled email link below to send your message directly.',
        mailtoHref: fallbackHref,
      });
      return;
    }

    if (result.rateLimited || result.quotaExceeded || result.status === 429) {
      const waitSec =
        result.retryAfterMs && result.retryAfterMs > 0
          ? Math.max(1, Math.ceil(result.retryAfterMs / 1000))
          : null;
      setSubmitState({
        status: 'error',
        message:
          data.message ||
          (waitSec
            ? `Message service rate limit reached. Please wait about ${waitSec}s or use the pre-filled email link below.`
            : 'Message service rate limit reached. Please wait briefly or use the pre-filled email link below.'),
        mailtoHref: fallbackHref,
      });
      return;
    }

    setSubmitState({
      status: 'error',
      message:
        data.message ||
        result.errorMessage ||
        'Message delivery failed. You can send directly using your email client below.',
      mailtoHref: fallbackHref,
    });
  };

  const socialItems = [
    {
      label: 'Email',
      ariaLabel: 'Open Email',
      href: `mailto:${PERSONAL_PROFILE.contact.email}`,
      icon: Mail,
      external: false,
      relMe: false,
    },
    {
      label: 'WhatsApp',
      ariaLabel: 'Open WhatsApp',
      href: PERSONAL_PROFILE.contact.whatsappUrl,
      icon: MessageCircle,
      external: true,
      relMe: false,
    },
    {
      label: 'GitHub',
      ariaLabel: 'Open GitHub',
      href: PERSONAL_PROFILE.contact.github,
      icon: Github,
      external: true,
      relMe: true,
    },
    {
      label: 'LinkedIn',
      ariaLabel: 'Open LinkedIn',
      href: PERSONAL_PROFILE.contact.linkedin,
      icon: Linkedin,
      external: true,
      relMe: true,
    },
    {
      label: 'Instagram',
      ariaLabel: 'Open Instagram',
      href: PERSONAL_PROFILE.contact.instagram,
      icon: Instagram,
      external: true,
      relMe: true,
    },
  ];

  return (
    <section
      id="contact"
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-16 scroll-mt-24 border-t border-white/10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left: Minimal Direct Channels (No exposed personal contact details) */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">08. Connect</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
              Start a Conversation
            </h2>
            <p className="mt-3 text-sm sm:text-base text-zinc-400 leading-relaxed">
              Whether it is a game collaboration, feedback on an early build, or an engineering
              opportunity — choose a channel below or send a direct message.
            </p>
          </div>

          <ul className="divide-y divide-white/10 border-t border-b border-white/10">
            {socialItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <a
                    href={item.href}
                    aria-label={item.ariaLabel}
                    target={item.external ? '_blank' : undefined}
                    rel={
                      item.external
                        ? item.relMe
                          ? 'me noopener noreferrer'
                          : 'noopener noreferrer'
                        : undefined
                    }
                    data-sfx="social"
                    data-spotlight
                    className="spotlight-surface neon-social-row group relative py-4 px-3 -mx-3 flex items-center justify-between gap-4 border border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  >
                    <div className="relative z-10 flex items-center gap-4">
                      <span className="w-10 h-10 border border-white/15 bg-zinc-950 flex items-center justify-center shrink-0 group-hover:border-red-500 group-hover:bg-red-950/45 group-hover:shadow-[0_0_16px_rgba(220,38,38,0.45)] transition-all duration-200">
                        <Icon className="w-4 h-4 text-zinc-300 group-hover:text-red-400 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-200" />
                      </span>
                      <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-wide text-zinc-100 group-hover:text-white transition-colors">
                        {item.label}
                      </span>
                    </div>
                    <ArrowUpRight className="relative z-10 w-4 h-4 text-zinc-500 group-hover:text-red-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right: Working Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-[#0B0C10]/95 border border-white/12 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-white/10 mb-6">
              <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                Send a Direct Message
              </h3>
              {serverConfigured === false && (
                <span className="text-xs text-zinc-400">
                  Mailto fallback ready
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-300 mb-2">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Enter your name"
                  aria-invalid={Boolean(errors.name)}
                  className="w-full px-4 py-3 text-sm text-white bg-[#07080B] border border-white/15 focus:outline-none focus:border-red-600 placeholder:text-zinc-600"
                />
                {errors.name && (
                  <p role="alert" className="mt-1.5 text-xs text-red-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-300 mb-2">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  className="w-full px-4 py-3 text-sm text-white bg-[#07080B] border border-white/15 focus:outline-none focus:border-red-600 placeholder:text-zinc-600"
                />
                {errors.email && (
                  <p role="alert" className="mt-1.5 text-xs text-red-400">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-300 mb-2">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder="Tell Kaif about your idea, feedback, or project..."
                  aria-invalid={Boolean(errors.message)}
                  className="w-full px-4 py-3 text-sm text-white bg-[#07080B] border border-white/15 focus:outline-none focus:border-red-600 placeholder:text-zinc-600 resize-y"
                />
                {errors.message && (
                  <p role="alert" className="mt-1.5 text-xs text-red-400">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  data-magnetic
                  data-sfx="cta"
                  disabled={submitState.status === 'loading'}
                  className="neon-btn-cta group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600 disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <Send className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  <span>{submitState.status === 'loading' ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>

            {/* Feedback states */}
            {submitState.status === 'success' && (
              <div
                role="status"
                className="mt-6 p-4 border border-emerald-700/50 bg-emerald-950/30 flex items-start gap-3 text-sm text-emerald-200"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Message Delivered</p>
                  <p className="mt-1 text-xs text-emerald-200/80">{submitState.message}</p>
                </div>
              </div>
            )}

            {(submitState.status === 'unconfigured' || submitState.status === 'error') && (
              <div
                role="alert"
                className="mt-6 p-4 border border-red-800/60 bg-red-950/25 space-y-3 text-sm text-zinc-200"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">
                      {submitState.status === 'unconfigured'
                        ? 'Email Delivery Not Configured on Server'
                        : 'Delivery Issue'}
                    </p>
                    <p className="mt-1 text-xs text-zinc-300 leading-relaxed">
                      {submitState.message}
                    </p>
                  </div>
                </div>

                <div className="pl-8">
                  <a
                    href={submitState.mailtoHref}
                    data-magnetic
                    data-sfx="social"
                    className="neon-btn-cta group inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600"
                  >
                    <Mail className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110" />
                    <span>Open Pre-filled Email</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

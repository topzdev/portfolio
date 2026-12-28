"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { profile } from "@/lib/data/profile";
import { contactLinks, contactSection } from "@/lib/data/socials";
import { cn, onContactPrefill } from "@/lib/utils";

const inputClassName = "field";

const inputErrorClassName = "border-red-600 dark:border-red-400";

const fileInputClassName = cn(
  inputClassName,
  "cursor-pointer file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-sky file:px-4 file:py-1.5 file:font-semibold file:text-link",
);

type FieldErrors = {
  name?: string;
  email?: string;
  message?: string;
  attachment?: string;
};

function validateContactForm(form: HTMLFormElement): FieldErrors {
  const errors: FieldErrors = {};
  const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim();
  const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim();
  const message = (form.elements.namedItem("message") as HTMLTextAreaElement).value.trim();

  if (!name) {
    errors.name = "Enter your name.";
  }

  if (!email) {
    errors.email = "Enter your email so I can reply.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "That email doesn’t look right. Check it for typos.";
  }

  if (!message) {
    errors.message = "Write a message first.";
  }

  const file = (form.elements.namedItem("attachment") as HTMLInputElement).files?.[0];
  if (file && file.size > contactSection.fileMaxBytes) {
    errors.attachment = "That file is over 7 MB. Pick a smaller one.";
  }

  return errors;
}

export function ContactSection({ title = contactSection.title, subtitle = contactSection.subtitle }) {
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(
    () =>
      onContactPrefill((message) => {
        const field = messageRef.current;
        if (!field) return;
        // Never overwrite something the visitor already wrote.
        if (!field.value.trim()) field.value = message;
        field.focus({ preventScroll: true });
        field.setSelectionRange(field.value.length, field.value.length);
      }),
    [],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const validationErrors = validateContactForm(form);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError(null);
      const [first] = Object.keys(validationErrors);
      (form.elements.namedItem(first) as HTMLElement).focus();
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setError(null);
    const formData = new FormData(form);
    formData.set("form-name", contactSection.formName);

    try {
      const response = await fetch("/__forms.html", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Form submission failed");
      }

      setSubmitted(true);
      form.reset();
    } catch {
      setError(contactSection.errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section">
      <div className="wrap">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="reveal">
            <h2 className="section-title">{title}</h2>
            <p className="mt-4 max-w-[30rem] text-lg text-ink-muted">{subtitle}</p>
            <ul className="mt-8 space-y-2 text-lg">
              {contactLinks.map((link) => (
                <li key={link.url}>
                  <a href={link.url} className="link">{link.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="reveal">
                        {submitted ? (
              <p
               
                role="status" className="rounded-2xl bg-sky p-6 text-lg font-semibold"
              >
                {contactSection.successMessage}
              </p>
            ) : (
              <form
                name={contactSection.formName}
                method="POST"
                data-netlify="true"
                data-netlify-honeypot="bot-field"
                encType="multipart/form-data"
                onSubmit={handleSubmit}
                className="space-y-5"
                noValidate
              >
                <input
                  type="hidden"
                  name="form-name"
                  value={contactSection.formName}
                />

                <p className="hidden" aria-hidden>
                  <label>
                    Don&apos;t fill this out:
                    <input name="bot-field" tabIndex={-1} autoComplete="off" />
                  </label>
                </p>

                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block font-semibold"
                  >
                    Your name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "name-error" : undefined}
                    onChange={() =>
                      setFieldErrors((current) => ({ ...current, name: undefined }))
                    }
                    className={cn(
                      inputClassName,
                      fieldErrors.name && inputErrorClassName,
                    )}
                  />
                  {fieldErrors.name ? (
                    <p id="name-error" role="alert" className="mt-2 text-red-700 dark:text-red-300">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block font-semibold"
                  >
                    Your email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    spellCheck={false}
                    required
                    autoComplete="email"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "email-error" : undefined}
                    onChange={() =>
                      setFieldErrors((current) => ({ ...current, email: undefined }))
                    }
                    className={cn(
                      inputClassName,
                      fieldErrors.email && inputErrorClassName,
                    )}
                  />
                  {fieldErrors.email ? (
                    <p id="email-error" role="alert" className="mt-2 text-red-700 dark:text-red-300">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="mb-2 block font-semibold"
                  >
                    Your message
                  </label>
                  <textarea
                    ref={messageRef}
                    id="message"
                    name="message"
                    required
                    rows={5}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? "message-error" : undefined}
                    onChange={() =>
                      setFieldErrors((current) => ({ ...current, message: undefined }))
                    }
                    className={cn(
                      inputClassName,
                      "resize-y",
                      fieldErrors.message && inputErrorClassName,
                    )}
                  />
                  {fieldErrors.message ? (
                    <p id="message-error" role="alert" className="mt-2 text-red-700 dark:text-red-300">
                      {fieldErrors.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="attachment"
                    className="mb-2 block font-semibold"
                  >
                    Attach a file (optional)
                  </label>
                  <input
                    id="attachment"
                    name="attachment"
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp,.zip"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.attachment)}
                    aria-describedby={fieldErrors.attachment ? "attachment-error attachment-hint" : "attachment-hint"}
                    onChange={() =>
                      setFieldErrors((current) => ({ ...current, attachment: undefined }))
                    }
                    className={cn(fileInputClassName, fieldErrors.attachment && inputErrorClassName)}
                  />
                  <p id="attachment-hint" className="mt-2 text-ink-muted">
                    {contactSection.fileHint}
                  </p>
                  {fieldErrors.attachment ? (
                    <p id="attachment-error" role="alert" className="mt-2 text-red-700 dark:text-red-300">
                      {fieldErrors.attachment}
                    </p>
                  ) : null}
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                  >
                    {error}{" "}
                    <a
                      href={`mailto:${profile.email}`}
                      className="font-medium underline"
                    >
                      {profile.email}
                    </a>
                  </p>
                )}

                <div>
                  <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={isSubmitting}>
                    {isSubmitting ? "Sending…" : "Send message"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

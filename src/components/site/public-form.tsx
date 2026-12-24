"use client";

import { type FormEvent, type ReactNode, useState } from "react";

type Status = { tone: "" | "ok" | "warn"; text: string };

/**
 * `js/forms.js` — validates every enabled control, posts the form to the
 * form service and reports the result in place.
 */
export function PublicForm({
  action,
  success = "Thanks, we received your request.",
  submitLabel,
  children,
}: {
  action: string;
  success?: string;
  submitLabel: string;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<Status>({ tone: "", text: "" });
  const [sending, setSending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus({ tone: "", text: "" });
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));

    const fields = Array.from(form.elements) as HTMLElement[];
    const bad = fields.filter(
      (el): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement =>
        (el instanceof HTMLInputElement ||
          el instanceof HTMLSelectElement ||
          el instanceof HTMLTextAreaElement ||
          el instanceof HTMLButtonElement) &&
        el.willValidate &&
        !el.checkValidity(),
    );
    if (bad.length) {
      bad.forEach((el) => el.setAttribute("aria-invalid", "true"));
      setStatus({ tone: "warn", text: "Please complete the highlighted fields." });
      bad[0].focus();
      return;
    }
    if (sending) return;

    setSending(true);
    try {
      const res = await fetch(action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        setStatus({ tone: "ok", text: success });
        form.reset();
      } else {
        setStatus({
          tone: "warn",
          text: "We could not send this. Please email leadscoutdata@gmail.com instead.",
        });
      }
    } catch {
      setStatus({
        tone: "warn",
        text: "We could not send this. Please email leadscoutdata@gmail.com instead.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="doc-form" onSubmit={onSubmit}>
      {children}
      <button type="submit" className="btn btn--primary btn--lg" disabled={sending}>
        {sending ? "Sending…" : submitLabel}
      </button>
      <div
        role="status"
        aria-live="polite"
        className={status.tone ? `callout callout--${status.tone}` : ""}
      >
        {status.text}
      </div>
    </form>
  );
}

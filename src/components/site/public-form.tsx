"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Status = { tone: "" | "ok" | "warn"; text: string };

/** Puts the request in the admin privacy queue. */
async function savePrivacyRequest(data: FormData): Promise<boolean> {
  if (data.get("_gotcha")) return true;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;
  const field = (name: string) => String(data.get(name) ?? "");
  const { error } = await supabase.rpc("submit_privacy_request", {
    p_type: field("request_type"),
    p_email: field("email"),
    p_name: field("name"),
    p_company: field("company"),
    p_details: field("details"),
  });
  return !error;
}

/**
 * `js/forms.js` — validates every enabled control, posts the form to the
 * form service and reports the result in place.
 */
export function PublicForm({
  action,
  success = "Thanks, we received your request.",
  submitLabel,
  privacyRequest = false,
  children,
}: {
  action: string;
  success?: string;
  submitLabel: string;
  /** Also save to the admin privacy queue. */
  privacyRequest?: boolean;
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
      const data = new FormData(form);
      // Either copy is enough: the queue row, or the email the form service sends.
      const [mailed, saved] = await Promise.all([
        fetch(action, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        }).then(
          (res) => res.ok,
          () => false,
        ),
        privacyRequest ? savePrivacyRequest(data).catch(() => false) : false,
      ]);
      if (mailed || saved) {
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
    <form method="post" className="doc-form" onSubmit={onSubmit}>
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

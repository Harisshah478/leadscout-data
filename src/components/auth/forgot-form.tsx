"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { Callout, Field, Input } from "@/components/ui/form";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { emailOk } from "./email";
import { AuthBrand } from "./auth-shell";

export function ForgotForm() {
  const [err, setErr] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));

    const emailEl = form.elements.namedItem("email") as HTMLInputElement;
    const email = emailEl.value.trim().toLowerCase();

    if (!emailOk(email)) {
      setErr("Enter the email you signed up with.");
      setSentTo("");
      emailEl.setAttribute("aria-invalid", "true");
      emailEl.focus();
      return;
    }

    setErr("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErr("Supabase is not configured.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("rate limit") || lower.includes("too many")) {
          setErr("Too many reset requests. Wait a few minutes and try again.");
        } else if (lower.includes("failed to fetch")) {
          setErr("Couldn't reach the reset service. Check your connection.");
        } else {
          setErr("Could not send the reset email. Try again in a moment.");
        }
        setSentTo("");
        return;
      }
      setSentTo(email);
    } catch {
      setErr("Couldn't reach the reset service. Check your connection.");
      setSentTo("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form method="post" className="auth__box" noValidate onSubmit={onSubmit}>
      <AuthBrand />
      <div>
        <h1>Reset your password</h1>
        <p className="sub" style={{ marginTop: 6 }}>
          Enter your work email and we will send a reset link.
        </p>
      </div>

      <Field label="Work email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>

      <div role="alert">
        {err && (
          <Callout tone="warn" icon="help">
            {err}
          </Callout>
        )}
      </div>

      <div role="status" aria-live="polite">
        {sentTo && (
          <Callout tone="ok" icon="check">
            If an account exists for <b>{sentTo}</b>, a reset link is on its way. Check spam if it
            doesn&apos;t arrive within a few minutes.
          </Callout>
        )}
      </div>

      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send reset link"}
      </button>

      <p className="muted" style={{ textAlign: "center" }}>
        <Link href="/login">Back to log in</Link>
      </p>
    </form>
  );
}

"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { Callout, Field, Input } from "@/components/ui/form";
import { emailOk } from "./email";
import { AuthBrand } from "./auth-shell";

export function ForgotForm() {
  const [err, setErr] = useState("");
  const [sentTo, setSentTo] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    setSentTo(email);
  }

  return (
    <form className="auth__box" noValidate onSubmit={onSubmit}>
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
            If an account exists for <b>{sentTo}</b>, a reset link is on its way. Prototype: no
            email is sent.
          </Callout>
        )}
      </div>

      <button className="btn btn--primary btn--lg btn--block" type="submit">
        Send reset link
      </button>

      <p className="muted" style={{ textAlign: "center" }}>
        <Link href="/login">Back to log in</Link>
      </p>
    </form>
  );
}

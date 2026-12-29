"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/overlays/toast";
import { Callout, Field, Input } from "@/components/ui/form";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthBrand } from "./auth-shell";

export function UpdatePasswordForm() {
  const router = useRouter();
  const toast = useToast();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));

    const pwEl = form.elements.namedItem("pw") as HTMLInputElement;
    const pw2El = form.elements.namedItem("pw2") as HTMLInputElement;
    const pw = pwEl.value;

    if (pw.length < 10) {
      setErr("Use at least 10 characters for your password.");
      pwEl.setAttribute("aria-invalid", "true");
      pwEl.focus();
      return;
    }
    if (pw !== pw2El.value) {
      setErr("The two passwords don't match.");
      pw2El.setAttribute("aria-invalid", "true");
      pw2El.focus();
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErr("Supabase is not configured.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) {
        setErr(
          error.message.toLowerCase().includes("same password")
            ? "Choose a password you haven't used before."
            : "That reset link has expired. Request a new one and try again.",
        );
        return;
      }
      toast("Password updated");
      router.replace("/app");
    } catch {
      setErr("Could not update your password. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form method="post" className="auth__box" noValidate onSubmit={onSubmit}>
      <AuthBrand />
      <div>
        <h1>Set a new password</h1>
        <p className="sub" style={{ marginTop: 6 }}>
          Pick a password for your LeadScout account.
        </p>
      </div>

      <Field
        label="New password"
        htmlFor="pw"
        hint="At least 10 characters. A passphrase of a few words works well."
        hintId="pw-h"
      >
        <Input
          id="pw"
          name="pw"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          aria-describedby="pw-h"
        />
      </Field>

      <Field label="Confirm new password" htmlFor="pw2">
        <Input
          id="pw2"
          name="pw2"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </Field>

      <div role="alert">
        {err && (
          <Callout tone="warn" icon="help">
            {err}
          </Callout>
        )}
      </div>

      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? "Updating…" : "Update password"}
      </button>

      <p className="muted" style={{ textAlign: "center" }}>
        <Link href="/forgot">Request a new reset link</Link>
      </p>
    </form>
  );
}

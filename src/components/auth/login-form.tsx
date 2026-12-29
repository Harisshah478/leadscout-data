"use client";

import { type FormEvent, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/overlays/toast";
import { Callout, Field, Input } from "@/components/ui/form";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthBrand } from "./auth-shell";
import { emailOk } from "./email";

function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

function currentSearch(): string {
  return window.location.search;
}

function safeNext(value: string | null): string {
  if (!value) return "/app";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/app";
  return value;
}

function loginError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "That email and password don't match.";
  if (lower.includes("email not confirmed")) {
    return "Confirm your email first. Check your inbox for the confirmation link.";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (lower.includes("failed to fetch")) return "Couldn't reach the sign-in service. Check your connection.";
  return message || "Could not sign you in.";
}

function mfaErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid") || lower.includes("code")) {
    return "That code isn't right. Check your authenticator app and try again.";
  }
  if (lower.includes("expired")) return "That code expired. Try again.";
  if (lower.includes("rate") || lower.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (lower.includes("failed to fetch")) return "Couldn't reach the sign-in service. Check your connection.";
  return message || "Could not verify that code.";
}

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const search = useSyncExternalStore(subscribe, currentSearch, () => "");
  const params = new URLSearchParams(search);
  const next = safeNext(params.get("next"));
  const linkError = params.get("error") === "link";
  const configError = params.get("error") === "config";
  const lockedError = params.get("error") === "locked";
  const mfaNeeded = params.get("error") === "mfa";

  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"password" | "mfa">("password");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  function sso(provider: string) {
    toast(`${provider} sign-in isn't set up yet. Use your email and password.`);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));

    const emailEl = form.elements.namedItem("email") as HTMLInputElement;
    const pwEl = form.elements.namedItem("pw") as HTMLInputElement;
    const email = emailEl.value.trim().toLowerCase();

    if (!emailOk(email)) {
      setErr("Enter the email you signed up with.");
      emailEl.setAttribute("aria-invalid", "true");
      emailEl.focus();
      return;
    }
    if (!pwEl.value) {
      setErr("Enter your password.");
      pwEl.setAttribute("aria-invalid", "true");
      pwEl.focus();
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
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email,
        password: pwEl.value,
      });
      if (error) {
        setErr(loginError(error.message));
        return;
      }

      if (signInData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("status")
          .eq("id", signInData.user.id)
          .maybeSingle();
        if (profile?.status && profile.status !== "Active") {
          await supabase.auth.signOut();
          setErr("This account has been locked. Contact support to restore access.");
          return;
        }
      }

      const { data: aal, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalError) {
        await supabase.auth.signOut();
        setErr("Couldn't check two-factor authentication. Try again.");
        return;
      }
      if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
        const { data: factors, error: factorError } = await supabase.auth.mfa.listFactors();
        const factor = factors?.totp?.find((f) => f.status === "verified");
        if (factorError || !factor) {
          await supabase.auth.signOut();
          setErr(
            "Two-factor authentication is required, but no authenticator is set up for this account. Contact support.",
          );
          return;
        }
        setPendingEmail(email);
        setFactorId(factor.id);
        setMfaCode("");
        setErr("");
        setStep("mfa");
        return;
      }
      router.replace(next);
    } catch {
      setErr("Couldn't reach the sign-in service. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function onMfaSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !factorId) return;
    const clean = mfaCode.replace(/\D/g, "");
    if (clean.length !== 6) {
      setErr("Enter the 6-digit code from your authenticator app.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErr("Supabase is not configured.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: clean,
      });
      if (error) {
        setErr(mfaErrorMessage(error.message));
        return;
      }
      router.replace(next);
    } catch {
      setErr("Couldn't reach the sign-in service. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function restartLogin() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Clear the local form even if the auth server is unreachable.
      }
    }
    setStep("password");
    setFactorId(null);
    setMfaCode("");
    setErr("");
  }

  if (step === "mfa") {
    return (
      <form className="auth__box" noValidate onSubmit={onMfaSubmit}>
        <AuthBrand />
        <div>
          <h1>Two-factor verification</h1>
          <p className="sub" style={{ marginTop: 6 }}>
            Enter the 6-digit code from your authenticator app
            {pendingEmail ? ` for ${pendingEmail}` : ""}.
          </p>
        </div>

        <Field label="Authentication code" htmlFor="mfa-code">
          <Input
            id="mfa-code"
            name="mfa-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={mfaCode}
            onChange={(e) => {
              setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setErr("");
            }}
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
          {busy ? "Verifying…" : "Verify and continue"}
        </button>

        <p className="muted" style={{ textAlign: "center" }}>
          <button className="link-btn" type="button" onClick={() => void restartLogin()}>
            Use a different account
          </button>
        </p>
      </form>
    );
  }

  return (
    <form className="auth__box" noValidate onSubmit={onSubmit}>
      <AuthBrand />
      <div>
        <h1>Welcome back</h1>
        <p className="sub" style={{ marginTop: 6 }}>
          Log in to your workspace.
        </p>
      </div>
      <div className="sso">
        <button className="btn btn--secondary" type="button" onClick={() => sso("Google")}>
          Continue with Google
        </button>
        <button className="btn btn--secondary" type="button" onClick={() => sso("Microsoft")}>
          Continue with Microsoft
        </button>
      </div>
      <div className="or">or</div>

      <Field label="Work email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>

      <div className="field">
        <div className="row row--between">
          <label htmlFor="pw">Password</label>
          <Link href="/forgot" style={{ fontSize: 13 }}>
            Forgot password?
          </Link>
        </div>
        <Input id="pw" name="pw" type="password" autoComplete="current-password" required />
      </div>

      <label className="check">
        <input type="checkbox" defaultChecked /> Keep me signed in on this device
      </label>

      <div role="alert">
        {linkError && (
          <Callout tone="warn" icon="help">
            That link is invalid or has expired. <Link href="/forgot">Request a new one</Link>.
          </Callout>
        )}
        {configError && (
          <Callout tone="warn" icon="help">
            Sign-in is unavailable because Supabase is not configured.
          </Callout>
        )}
        {mfaNeeded && !err && (
          <Callout tone="warn" icon="lock">
            Log in again and enter your two-factor code to continue.
          </Callout>
        )}
        {lockedError && !err && (
          <Callout tone="warn" icon="lock">
            This account has been locked. Contact support to restore access.
          </Callout>
        )}
        {err && (
          <Callout tone="warn" icon="help">
            {err}
          </Callout>
        )}
      </div>

      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? "Signing in…" : "Log in"}
      </button>

      <p className="muted" style={{ textAlign: "center" }}>
        New to LeadScout? <Link href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}

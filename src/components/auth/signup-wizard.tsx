"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/overlays/toast";
import { Callout, Check, Field, Input, Select } from "@/components/ui/form";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthBrand } from "./auth-shell";
import { companyFromEmail, emailOk } from "./email";

const STEP_LABELS = ["Your account", "Your company", "Your first search"] as const;
const MARKETS: [value: string, label: string][] = [
  ["Pakistan", "Pakistan"],
  ["GCC", "UAE / Saudi / Qatar"],
  ["UK", "United Kingdom"],
  ["North America", "US / Canada"],
];
const TEAM_SIZES: [value: string, label: string][] = [
  ["Just me", "Just me"],
  ["2-5", "2–5"],
  ["6-20", "6–20"],
  ["20+", "20+"],
];

/** Query-string helper — the wizard reads `?plan=`, `?q=`, `?email=`, `?sample=`. */
function searchParam(key: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}

export function SignupWizard() {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [pw, setPw] = useState("");
  const [pwm, setPwm] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ email: string; nextPath: string } | null>(null);

  const draft = useRef({ name: "", email: "", company: "", role: "", team: "", password: "" });
  const coRef = useRef<HTMLInputElement>(null);
  const icpRef = useRef<HTMLInputElement>(null);
  const prevStep = useRef(0);

  // carry `?email=` and `?sample=` into the first step (client-only query string)
  useEffect(() => {
    const email = searchParam("email");
    if (email) {
      const el = document.getElementById("email") as HTMLInputElement | null;
      if (el) el.value = email;
    }
    if (searchParam("sample")) {
      const box = document.getElementById("sample") as HTMLInputElement | null;
      if (box) box.checked = true;
    }
  }, []);

  // move focus to the first field of a newly shown step, never on first paint
  useEffect(() => {
    if (prevStep.current === step) return;
    prevStep.current = step;
    const form = document.querySelector<HTMLFormElement>(`.auth__box form[data-step="${step}"]`);
    const field = form?.querySelector<HTMLInputElement>("input,select");
    field?.focus();
  }, [step]);

  function go(next: number) {
    setErr("");
    setStep(next);
  }

  function fail(message: string, field: HTMLElement | null) {
    setErr(message);
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.focus();
    }
  }

  function clear(form: HTMLFormElement) {
    form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));
  }

  function sso(provider: string) {
    toast(`${provider} sign-in isn't set up yet. Use your email and password.`);
  }

  function submitStep1(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    clear(form);

    const nameEl = form.elements.namedItem("name") as HTMLInputElement;
    const emailEl = form.elements.namedItem("email") as HTMLInputElement;
    const pwEl = form.elements.namedItem("pw") as HTMLInputElement;
    const agreeEl = form.elements.namedItem("agree") as HTMLInputElement;
    const email = emailEl.value.trim().toLowerCase();

    if (!nameEl.value.trim())
      return fail("Enter your name so your team can recognise you.", nameEl);
    if (!emailOk(email))
      return fail(
        "That email doesn't look right. Check for a typo, like you@company.com.",
        emailEl,
      );
    if (pwEl.value.length < 10) return fail("Use at least 10 characters for your password.", pwEl);
    if (!agreeEl.checked)
      return fail("Please accept the Terms and Privacy Policy to continue.", agreeEl);

    setErr("");
    draft.current.name = nameEl.value.trim().slice(0, 120);
    draft.current.email = email;
    draft.current.password = pwEl.value;

    const guessed = companyFromEmail(email);
    if (guessed && coRef.current) {
      coRef.current.value = guessed;
      toast(`Found your company from ${email.split("@")[1]}`);
    }

    const q = searchParam("q");
    if (q && icpRef.current) icpRef.current.value = q;

    go(1);
  }

  function submitStep2(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    clear(form);

    draft.current.company = (form.elements.namedItem("co") as HTMLInputElement).value.trim();
    draft.current.role = (form.elements.namedItem("role") as HTMLSelectElement).value;
    const team = form.querySelector<HTMLInputElement>("input[name=ts]:checked");
    draft.current.team = team ? team.value : "";
    go(2);
  }

  async function finish(skip: boolean) {
    if (busy) return;
    setErr("");
    const icp = skip ? "" : (icpRef.current?.value.trim() ?? "");
    const rawPlan = searchParam("plan") || "free";
    const plan = rawPlan === "free" || rawPlan === "payg" ? "free" : rawPlan;
    const sample = document.getElementById("sample") as HTMLInputElement | null;
    const markets = Array.from(
      document.querySelectorAll<HTMLInputElement>("#signup-markets input:checked"),
    ).map((c) => c.value);
    const nextPath = icp ? `/app/search?q=${encodeURIComponent(icp)}` : "/app";

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErr("Supabase is not configured.");
      return;
    }

    setBusy(true);
    try {
      const email = draft.current.email;
      const { data, error } = await supabase.auth.signUp({
        email,
        password: draft.current.password,
        options: {
          data: {
            name: draft.current.name,
            company: draft.current.company || `${draft.current.name.split(" ")[0]}'s workspace`,
            role: draft.current.role,
            team: draft.current.team,
            plan,
            markets,
            sample: !skip && !!sample?.checked,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("already registered") || lower.includes("already exists")) {
          setErr("You already have an account with that email. Log in instead.");
        } else if (lower.includes("rate limit") || lower.includes("too many")) {
          setErr("Too many sign-up attempts. Wait a few minutes and try again.");
        } else if (lower.includes("password")) {
          setErr(error.message);
        } else {
          setErr("Could not create your account. Check your details and try again.");
        }
        return;
      }

      if (data.session) {
        router.replace(nextPath);
        return;
      }
      setSent({ email, nextPath });
    } catch {
      setErr("Couldn't reach the sign-up service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!sent || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: sent.email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(sent.nextPath)}`,
        },
      });
      if (error) {
        toast(
          error.message.toLowerCase().includes("rate limit")
            ? "Wait a minute before requesting another email."
            : "Could not resend the email. Try again shortly.",
        );
      } else {
        toast("Confirmation email sent");
      }
    } catch {
      toast("Couldn't reach the sign-up service.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="auth__box">
        <AuthBrand />
        <div>
          <h1>Check your inbox</h1>
          <p className="sub" style={{ marginTop: 6 }}>
            We sent a confirmation link to <b>{sent.email}</b>. Open it to finish setting up your
            workspace.
          </p>
        </div>
        <Callout icon="help">
          The link expires after a while. If it doesn&apos;t arrive, check spam or resend it below.
        </Callout>
        <button
          className="btn btn--primary btn--lg btn--block"
          type="button"
          disabled={busy}
          onClick={() => void resend()}
        >
          {busy ? "Sending…" : "Resend confirmation email"}
        </button>
        <p className="muted" style={{ textAlign: "center" }}>
          Already confirmed? <Link href="/login">Log in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth__box">
      <AuthBrand />
      <div className="stepper" aria-hidden="true">
        {STEP_LABELS.map((_, i) => (
          <i key={i} className={i <= step ? "is-on" : ""} />
        ))}
      </div>
      <p className="muted" aria-live="polite">
        Step {step + 1} of 3 · {STEP_LABELS[step]}
      </p>

      {/* STEP 1: minimum fields only (Hick's law), SSO first (Jakob's law) */}
      <form className="stack" data-step={0} hidden={step !== 0} noValidate onSubmit={submitStep1}>
        <div>
          <h1>Create your free account</h1>
          <p className="sub" style={{ marginTop: 6 }}>
            100 credits on us. No card, no contract.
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
        <div className="or">or with email</div>

        <Field label="Full name" htmlFor="name">
          <Input id="name" name="name" autoComplete="name" required />
        </Field>

        <Field
          label="Work email"
          htmlFor="email"
          hint="Use your company email and we'll fill in your company details."
          hintId="email-h"
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby="email-h"
          />
        </Field>

        <Field
          label="Password"
          htmlFor="pw"
          hint="At least 10 characters. A passphrase of a few words works well."
          hintId="pw-h"
        >
          <span className="input-wrap">
            <Input
              id="pw"
              name="pw"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              minLength={10}
              required
              aria-describedby="pw-h"
              style={{ paddingRight: 64 }}
              value={pw}
              onChange={(e) => {
                const v = e.target.value;
                setPw(v);
                let s = 0;
                if (v.length >= 10) s++;
                if (v.length >= 14) s++;
                if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
                if (/[\d\W]/.test(v)) s++;
                setPwm(v ? Math.max(1, s) : 0);
              }}
            />
            <button
              className="btn btn--ghost btn--sm"
              type="button"
              style={{ position: "absolute", right: 4, top: 4 }}
              aria-label={showPw ? "Hide password" : "Show password"}
              onClick={() => setShowPw((v) => !v)}
            >
              {showPw ? "Hide" : "Show"}
            </button>
          </span>
          <div className="pwmeter" data-s={pwm} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </Field>

        <Check
          id="agree"
          name="agree"
          required
          label={
            <>
              I agree to the <Link href="/terms">Terms</Link>,{" "}
              <Link href="/acceptable-use">Acceptable Use</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>
            </>
          }
        />

        <div role="alert">
          {err && (
            <Callout tone="warn" icon="help">
              {err}
            </Callout>
          )}
        </div>

        <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
          Continue
        </button>

        <p className="muted" style={{ textAlign: "center" }}>
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </form>

      {/* STEP 2: company details pre-filled from the email domain (form shortening) */}
      <form className="stack" data-step={1} hidden={step !== 1} noValidate onSubmit={submitStep2}>
        <div>
          <h1>About your company</h1>
          <p className="sub" style={{ marginTop: 6 }}>
            We pre-filled what we could. Check it and carry on.
          </p>
        </div>

        <Field label="Company name" htmlFor="co">
          <Input id="co" name="co" autoComplete="organization" ref={coRef} />
        </Field>

        <Field label="Your role" htmlFor="role">
          <Select id="role" name="role" defaultValue="Founder / CEO">
            <option>Founder / CEO</option>
            <option>Sales</option>
            <option>Marketing</option>
            <option>Recruiting</option>
            <option>Agency / Freelancer</option>
            <option>Other</option>
          </Select>
        </Field>

        <div className="field">
          <span className="label" id="ts-l">
            Team size
          </span>
          <div className="choice" role="radiogroup" aria-labelledby="ts-l">
            {TEAM_SIZES.map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="ts" value={value} defaultChecked={value === "Just me"} />{" "}
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="row">
          <button className="btn btn--ghost" type="button" onClick={() => go(0)}>
            Back
          </button>
          <button className="btn btn--primary grow" type="submit">
            Continue
          </button>
        </div>
      </form>

      {/* STEP 3: capture intent so the first screen is pre-populated, never empty */}
      <form
        className="stack"
        data-step={2}
        hidden={step !== 2}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          finish(false);
        }}
      >
        <div>
          <h1>Who do you want to reach?</h1>
          <p className="sub" style={{ marginTop: 6 }}>
            We&apos;ll open your first search with this. You can change it any time.
          </p>
        </div>

        <Field label="Describe your ideal buyer" htmlFor="icp">
          <Input
            id="icp"
            name="icp"
            placeholder="e.g. HR managers at software companies in Lahore"
            ref={icpRef}
          />
        </Field>

        <div className="field">
          <span className="label" id="mk-l">
            Markets
          </span>
          <div className="choice" role="group" aria-labelledby="mk-l" id="signup-markets">
            {MARKETS.map(([value, label]) => (
              <label key={value}>
                <input type="checkbox" value={value} defaultChecked={value === "Pakistan"} />{" "}
                {label}
              </label>
            ))}
          </div>
        </div>

        <Check
          id="sample"
          name="sample"
          label="Also send me a free hand-built sample of 25 contacts"
        />

        <div role="alert">
          {err && (
            <Callout tone="warn" icon="help">
              {err}
            </Callout>
          )}
        </div>

        <div className="row">
          <button className="btn btn--ghost" type="button" onClick={() => go(1)} disabled={busy}>
            Back
          </button>
          <button className="btn btn--primary grow" type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Open my workspace"}
          </button>
        </div>
        <button
          className="link-btn"
          type="button"
          style={{ justifySelf: "center" }}
          disabled={busy}
          onClick={() => void finish(true)}
        >
          Skip for now
        </button>
      </form>
    </div>
  );
}

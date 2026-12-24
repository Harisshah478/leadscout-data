"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/overlays/toast";
import { Callout, Field, Input } from "@/components/ui/form";
import { rehydrateSession, useSession, type User } from "@/stores/session";
import { AuthBrand } from "./auth-shell";
import { emailOk, nameFromEmail } from "./email";

const SSO_DEMO: User = {
  name: "Demo User",
  email: "demo@yourcompany.com",
  company: "Your Company",
  plan: "free",
};

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const signIn = useSession((s) => s.signIn);
  const previous = useSession((s) => s.user);
  const [err, setErr] = useState("");

  useEffect(() => {
    rehydrateSession();
  }, []);

  function enter(user: User, next = "/app") {
    signIn(user);
    router.replace(next);
  }

  function sso(provider: string) {
    toast(`${provider} sign-in needs the backend. Using the demo workspace.`);
    setTimeout(() => enter(SSO_DEMO), 700);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    enter({
      name:
        previous && previous.email === email && previous.name
          ? previous.name
          : nameFromEmail(email),
      email,
      company: previous?.company || "Your Company",
      plan: previous?.plan || "growth",
    });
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
        {err && (
          <Callout tone="warn" icon="help">
            {err}
          </Callout>
        )}
      </div>

      <button className="btn btn--primary btn--lg btn--block" type="submit">
        Log in
      </button>

      <Callout icon="help">
        Prototype: any email and password opens the demo workspace. Staff can open the{" "}
        <Link href="/admin">admin console</Link>.
      </Callout>

      <p className="muted" style={{ textAlign: "center" }}>
        New to LeadScout? <Link href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}

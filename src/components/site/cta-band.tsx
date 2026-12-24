"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/overlays/toast";

/** Email capture above the footer — hands the address to sign-up as `?email=`. */
export function CtaBand() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);

  return (
    <div className="cta-band">
      <div>
        <h2>Your next 100 customers are already in here.</h2>
        <p>Start with 100 free credits. No card, no contract, cancel any time.</p>
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const value = email.trim();
          if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
            setInvalid(true);
            e.currentTarget.querySelector<HTMLInputElement>("input")?.focus();
            toast("Enter a valid work email, like you@company.com", { bad: true });
            return;
          }
          setInvalid(false);
          router.push(`/signup${value ? `?email=${encodeURIComponent(value)}` : ""}`);
        }}
      >
        <label className="sr-only" htmlFor="cta-email">
          Work email
        </label>
        <input
          className="input"
          id="cta-email"
          name="email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          aria-invalid={invalid || undefined}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn btn--primary btn--lg" type="submit">
          Create free account
        </button>
        <small>We&apos;ll pre-fill your company details from your email domain.</small>
      </form>
    </div>
  );
}

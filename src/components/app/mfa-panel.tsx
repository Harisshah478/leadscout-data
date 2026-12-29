"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Field, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/supabase/queries";

interface TotpFactor {
  id: string;
  friendly_name?: string;
  created_at?: string;
}

interface Enrollment {
  factorId: string;
  qr: string;
  secret: string;
}

function mfaError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid") || lower.includes("code")) {
    return "That code isn't right. Check your authenticator app and try again.";
  }
  if (lower.includes("expired")) return "That code expired. Try again.";
  if (lower.includes("rate") || lower.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (lower.includes("aal2")) {
    return "Verify two-factor again in this browser before changing it.";
  }
  return message || "Couldn't complete two-factor setup.";
}

export function MfaPanel({ required = false }: { required?: boolean }) {
  const toast = useToast();
  const [factors, setFactors] = useState<TotpFactor[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        if (alive) setLoadError("Supabase is not configured.");
        return;
      }
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!alive) return;
      if (error) {
        setLoadError(errorMessage(error));
        return;
      }
      setLoadError("");
      setFactors(
        (data?.totp ?? [])
          .filter((f) => f.status === "verified")
          .map((f) => ({
            id: f.id,
            friendly_name: f.friendly_name,
            created_at: f.created_at,
          })),
      );
    }
    void load();
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  async function startEnrollment() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("Supabase is not configured.", { bad: true });
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const list = await supabase.auth.mfa.listFactors();
      for (const stale of list.data?.all ?? []) {
        if (stale.factor_type === "totp" && stale.status !== "verified") {
          await supabase.auth.mfa.unenroll({ factorId: stale.id });
        }
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "LeadScout",
      });
      if (error || !data || !data.totp) {
        setErr(mfaError(error?.message ?? ""));
        return;
      }
      setCode("");
      setEnrollment({
        factorId: data.id,
        qr: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function cancelEnrollment() {
    const supabase = getSupabaseBrowserClient();
    const factorId = enrollment?.factorId;
    setEnrollment(null);
    setCode("");
    setErr("");
    if (supabase && factorId) {
      await supabase.auth.mfa.unenroll({ factorId }).catch(() => undefined);
    }
  }

  async function verifyEnrollment() {
    if (!enrollment) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErr("Supabase is not configured.");
      return;
    }
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) {
      setErr("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollment.factorId,
        code: clean,
      });
      if (error) {
        setErr(mfaError(error.message));
        return;
      }
      setEnrollment(null);
      setCode("");
      setReloadKey((k) => k + 1);
      toast("Two-factor authentication enabled");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function disableFactor(factorId: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("Supabase is not configured.", { bad: true });
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) {
        toast(mfaError(error.message), { bad: true });
        return;
      }
      setRemoveId(null);
      setReloadKey((k) => k + 1);
      toast("Two-factor authentication disabled");
    } catch (e) {
      toast(errorMessage(e), { bad: true });
    } finally {
      setBusy(false);
    }
  }

  const active = (factors ?? []).find((f) => f.id === removeId) ?? null;

  return (
    <div className="stack" style={{ gap: 12 }}>
      {required && (
        <Callout tone="warn" icon="shield">
          Two-factor authentication is required for staff accounts. Set up an authenticator app,
          then open the admin console again.
        </Callout>
      )}

      {enrollment ? (
        <div className="stack" style={{ gap: 12 }}>
          <div>
            <b>Set up your authenticator app</b>
            <p className="sub">
              Scan this QR code with Google Authenticator, 1Password, Authy or another TOTP app.
            </p>
          </div>
          <div className="row row--wrap" style={{ gap: 18, alignItems: "flex-start" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase returns an inline SVG data URL */}
            <img
              src={enrollment.qr}
              alt="QR code for your authenticator app"
              width={190}
              height={190}
              style={{
                background: "#fff",
                padding: 10,
                borderRadius: "var(--r)",
                border: "1px solid var(--line)",
              }}
            />
            <div className="stack grow" style={{ gap: 10, minWidth: 220 }}>
              <div className="field">
                <span className="label">Can&apos;t scan? Enter this key manually</span>
                <code
                  className="mono"
                  style={{
                    display: "block",
                    padding: "8px 10px",
                    border: "1px solid var(--line-strong)",
                    borderRadius: "var(--r)",
                    wordBreak: "break-all",
                  }}
                >
                  {enrollment.secret}
                </code>
              </div>
              <Field label="6-digit code" htmlFor="mfa-enroll-code">
                <Input
                  id="mfa-enroll-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setErr("");
                  }}
                />
              </Field>
              {err && (
                <Callout tone="warn" icon="help">
                  {err}
                </Callout>
              )}
              <div className="row row--wrap">
                <button
                  className="btn btn--primary"
                  type="button"
                  disabled={busy || code.length !== 6}
                  onClick={() => void verifyEnrollment()}
                >
                  {busy ? "Verifying…" : "Verify & enable"}
                </button>
                <button
                  className="btn btn--secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => void cancelEnrollment()}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {loadError && (
            <Callout tone="warn" icon="help">
              Couldn&apos;t load two-factor status: {loadError}
            </Callout>
          )}
          {factors === null && !loadError && <span className="muted">Checking two-factor…</span>}
          {factors !== null && factors.length === 0 && (
            <div className="row row--wrap">
              <div className="grow">
                <b>Authenticator app (TOTP)</b>
                <p className="sub">
                  Add a 6-digit code from your authenticator app when you sign in.
                </p>
              </div>
              <button
                className="btn btn--primary"
                type="button"
                disabled={busy}
                onClick={() => void startEnrollment()}
              >
                {busy ? "Starting…" : "Set up 2FA"}
              </button>
            </div>
          )}
          {factors !== null &&
            factors.map((f) => (
              <div className="row row--wrap" key={f.id}>
                <Icon name="shield" />
                <div className="grow">
                  <b>{f.friendly_name || "Authenticator app"}</b>
                  <p className="sub">
                    {f.created_at
                      ? `Enabled ${new Date(f.created_at).toLocaleDateString()}`
                      : "Authenticator app"}
                  </p>
                </div>
                <StatusBadge status="Active" />
                <button
                  className="btn btn--secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => setRemoveId(f.id)}
                >
                  Disable
                </button>
              </div>
            ))}
          {err && !enrollment && (
            <Callout tone="warn" icon="help">
              {err}
            </Callout>
          )}
        </>
      )}

      <ConfirmDialog
        open={active !== null}
        onOpenChange={(v) => {
          if (!v) setRemoveId(null);
        }}
        title="Disable two-factor authentication?"
        desc="You will only need your password to sign in until you set up an authenticator app again."
        ok="Disable 2FA"
        danger
        onOk={async () => {
          if (active) await disableFactor(active.id);
        }}
      />
    </div>
  );
}

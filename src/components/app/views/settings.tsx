"use client";

import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Input, Select, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { useSession } from "@/stores/session";

const TABS = ["profile", "workspace", "notif", "security", "privacy"] as const;
type Tab = (typeof TABS)[number];

export function SettingsView() {
  const toast = useToast();
  const user = useSession((s) => s.user);
  const [tab, setTab] = useState<Tab>("profile");
  const [name, setName] = useState(user?.name ?? "");
  const [company, setCompany] = useState(user?.company ?? "");
  const [tz, setTz] = useState("Asia/Karachi (PKT)");
  const [fmt, setFmt] = useState("CSV");
  const [bulkWarn, setBulkWarn] = useState(true);
  const [skipUnlocked, setSkipUnlocked] = useState(true);
  const [notif, setNotif] = useState([true, true, true, true, false]);
  const [mfaOpen, setMfaOpen] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpErr, setOtpErr] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [confirmErr, setConfirmErr] = useState(false);
  const [sessions, setSessions] = useState(2);

  return (
    <>
      <PageHeader title="Settings" />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const i = TABS.indexOf(tab);
              const next =
                TABS[(i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length];
              setTab(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}
            id={`tab-${t}`}
          >
            {t === "profile"
              ? "Profile"
              : t === "workspace"
                ? "Workspace"
                : t === "notif"
                  ? "Notifications"
                  : t === "security"
                    ? "Security"
                    : "Data & privacy"}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <section className="card">
          <form
            className="card__bd stack"
            style={{ maxWidth: 520 }}
            onSubmit={(e) => {
              e.preventDefault();
              useSession.setState((s) =>
                s.user ? { user: { ...s.user, name: name.trim() || s.user.name } } : s,
              );
              toast("Saved");
            }}
          >
            <div className="row">
              <Avatar name={user?.name ?? "User"} large />
              <button
                className="btn btn--secondary btn--sm"
                type="button"
                onClick={() => toast("Photo uploads arrive with the backend.")}
              >
                Change photo
              </button>
            </div>
            <div className="field">
              <label htmlFor="pn">Full name</label>
              <Input id="pn" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pe">Email</label>
              <Input id="pe" value={user?.email ?? ""} disabled />
              <span className="hint">Contact support to change your login email.</span>
            </div>
            <div className="field">
              <label htmlFor="tz">Time zone</label>
              <Select id="tz" value={tz} onChange={(e) => setTz(e.target.value)}>
                <option>Asia/Karachi (PKT)</option>
                <option>Asia/Dubai (GST)</option>
                <option>Europe/London</option>
              </Select>
            </div>
            <button className="btn btn--primary" type="submit" style={{ justifySelf: "start" }}>
              Save changes
            </button>
          </form>
        </section>
      )}

      {tab === "workspace" && (
        <>
          <section className="card">
            <form
              className="card__bd stack"
              style={{ maxWidth: 520 }}
              onSubmit={(e) => {
                e.preventDefault();
                useSession.setState((s) =>
                  s.user ? { user: { ...s.user, company: company.trim() || s.user.company } } : s,
                );
                toast("Saved");
              }}
            >
              <div className="field">
                <label htmlFor="wn">Workspace name</label>
                <Input id="wn" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="wd">Default export format</label>
                <Select id="wd" value={fmt} onChange={(e) => setFmt(e.target.value)}>
                  <option>CSV</option>
                  <option>Excel</option>
                  <option>Google Sheets</option>
                </Select>
              </div>
              <Switch
                checked={bulkWarn}
                onChange={setBulkWarn}
                label="Warn me before unlocking more than 100 contacts at once"
              />
              <Switch
                checked={skipUnlocked}
                onChange={setSkipUnlocked}
                label="Skip contacts already unlocked by teammates"
              />
              <button className="btn btn--primary" type="submit" style={{ justifySelf: "start" }}>
                Save
              </button>
            </form>
          </section>
          <section className="card" style={{ borderColor: "var(--bad)" }}>
            <div className="card__bd row row--wrap">
              <div className="grow">
                <b>Delete workspace</b>
                <p className="sub">
                  Removes all lists, exports and members. Unused credits are not refunded.
                </p>
              </div>
              <button className="btn btn--danger" type="button" onClick={() => setDelOpen(true)}>
                Delete workspace
              </button>
            </div>
          </section>
        </>
      )}

      {tab === "notif" && (
        <section className="card">
          <div className="card__bd stack" style={{ maxWidth: 560 }}>
            {[
              "Weekly saved-search digest",
              "Job changes on my saved contacts",
              "Low credit balance (under 10%)",
              "Done-for-you list delivered",
              "Product news and offers",
            ].map((label, i) => (
              <Switch
                key={label}
                checked={notif[i]}
                onChange={(v) => setNotif((a) => a.map((x, j) => (j === i ? v : x)))}
                label={label}
              />
            ))}
          </div>
        </section>
      )}

      {tab === "security" && (
        <section className="card">
          <div className="card__bd stack" style={{ maxWidth: 600 }}>
            <div className="row row--wrap">
              <div className="grow">
                <b>Two-factor authentication</b>
                <p className="sub">Use an authenticator app for a 6-digit code at log in.</p>
              </div>
              <button
                className="btn btn--primary"
                type="button"
                onClick={() => {
                  setOtp("");
                  setOtpErr(false);
                  setMfaOpen(true);
                }}
              >
                Turn on
              </button>
            </div>
            <hr className="divider" />
            <div className="row row--wrap">
              <div className="grow">
                <b>Password</b>
                <p className="sub">Last changed 3 months ago.</p>
              </div>
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => toast("Password reset emails arrive with the backend.")}
              >
                Change password
              </button>
            </div>
            <hr className="divider" />
            <b>Active sessions</b>
            <ul
              className="list"
              style={{ border: "1px solid var(--line)", borderRadius: "var(--r)" }}
            >
              <li>
                <Icon name="globe" />
                <div className="grow">
                  <b>Chrome on Windows</b>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    Lahore · this device
                  </div>
                </div>
                <StatusBadge status="Active" />
              </li>
              {sessions > 1 && (
                <li>
                  <Icon name="phone" />
                  <div className="grow">
                    <b>Safari on iPhone</b>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      Karachi · 2 days ago
                    </div>
                  </div>
                  <button
                    className="btn btn--ghost btn--sm"
                    type="button"
                    onClick={() => {
                      setSessions(1);
                      toast("Signed out of that device");
                    }}
                  >
                    Sign out
                  </button>
                </li>
              )}
            </ul>
          </div>
        </section>
      )}

      {tab === "privacy" && (
        <section className="card">
          <div className="card__bd stack" style={{ maxWidth: 600 }}>
            <p className="sub">
              You are the controller of the contact data you export. Keep it for legitimate B2B
              outreach and honour opt-outs.
            </p>
            <div className="row row--wrap">
              <div className="grow">
                <b>Download my account data</b>
                <p className="sub">Profile, activity log and invoices as a ZIP.</p>
              </div>
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => toast("We'll email a download link within 24 hours")}
              >
                Request export
              </button>
            </div>
            <hr className="divider" />
            <div className="row row--wrap">
              <div className="grow">
                <b>Data processing agreement</b>
                <p className="sub">Available on the Business plan.</p>
              </div>
              <Link className="btn btn--secondary" href="/privacy">
                View policy
              </Link>
            </div>
          </div>
        </section>
      )}

      <Modal
        open={mfaOpen}
        onOpenChange={setMfaOpen}
        title="Set up two-factor"
        desc="Scan the code with Google Authenticator or Microsoft Authenticator, then enter the 6-digit code."
        ok="Verify"
        onOk={() => {
          if (!/^\d{6}$/.test(otp)) {
            setOtpErr(true);
            return;
          }
          setMfaOpen(false);
          toast("Two-factor is on");
        }}
      >
        <div
          style={{
            width: 140,
            height: 140,
            margin: "0 auto 14px",
            borderRadius: 12,
            background:
              "repeating-conic-gradient(var(--text) 0 25%,transparent 0 50%) 0 0/20px 20px",
          }}
          aria-label="QR code placeholder"
          role="img"
        />
        <div className="field">
          <label htmlFor="otp">6-digit code</label>
          <Input
            id="otp"
            className="mono"
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
            aria-invalid={otpErr || undefined}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value);
              setOtpErr(false);
            }}
          />
        </div>
      </Modal>

      <Modal
        open={delOpen}
        onOpenChange={setDelOpen}
        title="Delete this workspace?"
        desc={`This permanently deletes all lists, exports and members of ${user?.company ?? "this workspace"}. It can't be undone.`}
        ok="Delete forever"
        danger
        onOk={() => {
          if (confirmName !== user?.company) {
            setConfirmErr(true);
            return;
          }
          setDelOpen(false);
          toast("In the real app the workspace would now be deleted.");
        }}
      >
        <div className="field">
          <label htmlFor="dc">
            Type <b>{user?.company}</b> to confirm
          </label>
          <Input
            id="dc"
            autoComplete="off"
            aria-invalid={confirmErr || undefined}
            value={confirmName}
            onChange={(e) => {
              setConfirmName(e.target.value);
              setConfirmErr(false);
            }}
          />
        </div>
      </Modal>
    </>
  );
}

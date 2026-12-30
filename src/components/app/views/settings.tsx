"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { MfaPanel } from "@/components/app/mfa-panel";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/supabase/queries";
import { useSession, type User, type WorkspaceSettings } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";

const TABS = ["profile", "workspace", "notif", "security", "privacy"] as const;
type Tab = (typeof TABS)[number];

function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

function currentSearch(): string {
  return window.location.search;
}

const NOTIF_LABELS = [
  "Weekly saved-search digest",
  "Job changes on my saved contacts",
  "Low credit balance (under 10%)",
  "Done-for-you list delivered",
  "Product news and offers",
];

function initialNotif(settings?: WorkspaceSettings): boolean[] {
  const base = [true, true, true, true, false];
  if (!Array.isArray(settings?.notifications)) return base;
  return base.map((fallback, i) =>
    typeof settings.notifications?.[i] === "boolean" ? settings.notifications[i] : fallback,
  );
}

export function SettingsView() {
  const user = useSession((s) => s.user);
  const search = useSyncExternalStore(subscribe, currentSearch, () => "");
  if (!user) {
    return (
      <>
        <PageHeader title="Settings" />
        <p className="muted">Loading settings…</p>
      </>
    );
  }
  const params = new URLSearchParams(search);
  const tabParam = params.get("tab");
  const initialTab: Tab = TABS.includes(tabParam as Tab) ? (tabParam as Tab) : "profile";
  const mfaRequired = params.get("mfa") === "required";
  return (
    <SettingsForm
      key={`${user.id ?? user.email}:${initialTab}:${mfaRequired ? "mfa" : ""}`}
      user={user}
      initialTab={initialTab}
      mfaRequired={mfaRequired}
    />
  );
}

function SettingsForm({
  user,
  initialTab,
  mfaRequired,
}: {
  user: User;
  initialTab: Tab;
  mfaRequired: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const signOut = useSession((s) => s.signOut);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [name, setName] = useState(user.name);
  const [company, setCompany] = useState(user.company);
  const [tz, setTz] = useState(user.settings?.timezone ?? "Asia/Karachi (PKT)");
  const [fmt, setFmt] = useState(user.settings?.format ?? "CSV");
  const [bulkWarn, setBulkWarn] = useState(user.settings?.bulkWarn ?? true);
  const [skipUnlocked, setSkipUnlocked] = useState(user.settings?.skipUnlocked ?? true);
  const [notif, setNotif] = useState(() => initialNotif(user.settings));
  const [profileSaving, setProfileSaving] = useState(false);
  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  async function saveProfile() {
    const clean = name.trim();
    if (!clean) {
      toast("Enter your name", { bad: true });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user.id) {
      toast("Sign in again to save your profile.", { bad: true });
      return;
    }
    setProfileSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ name: clean, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    setProfileSaving(false);
    if (error) {
      toast(`Couldn't save your profile: ${errorMessage(error)}`, { bad: true });
      return;
    }
    useSession.setState((s) => (s.user ? { user: { ...s.user, name: clean } } : s));
    setName(clean);
    useWorkspace.getState().log("Updated profile", "gear");
    toast("Saved");
  }

  async function saveWorkspace(includeName: boolean) {
    const cleanCompany = company.trim();
    if (includeName && !cleanCompany) {
      toast("Enter a workspace name", { bad: true });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("Sign in again to save your workspace.", { bad: true });
      return;
    }
    const settings: WorkspaceSettings = {
      ...(user.settings ?? {}),
      timezone: tz,
      format: fmt,
      bulkWarn,
      skipUnlocked,
      notifications: notif,
    };
    setWorkspaceSaving(true);
    const { data, error } = await supabase.rpc("update_workspace", {
      p_name: includeName ? cleanCompany : null,
      p_extra: { settings },
    });
    setWorkspaceSaving(false);
    if (error) {
      toast(`Couldn't save settings: ${errorMessage(error)}`, { bad: true });
      return;
    }
    const result = (data ?? {}) as Record<string, unknown>;
    const savedName =
      typeof result.name === "string" && result.name.trim() ? result.name : user.company;
    useSession.setState((s) =>
      s.user ? { user: { ...s.user, company: savedName, settings } } : s,
    );
    if (includeName) setCompany(savedName);
    useWorkspace.getState().log(includeName ? "Updated workspace settings" : "Updated preferences", "gear");
    toast("Saved");
  }

  async function signOutEverywhere() {
    await signOut();
    useWorkspace.getState().reset();
    setSignOutOpen(false);
    router.replace("/login");
    router.refresh();
  }

  async function deleteWorkspace() {
    if (deleteText.trim().toUpperCase() !== "DELETE") {
      toast("Type DELETE to confirm workspace deletion.", { bad: true });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("Supabase is not configured.", { bad: true });
      return;
    }
    const { error } = await supabase.rpc("delete_workspace");
    if (error) {
      toast(`Couldn't delete workspace: ${errorMessage(error)}`, { bad: true });
      return;
    }
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // The server-side account is already deleted; keep clearing local state.
    }
    useSession.setState({ user: null, hydrated: true, loading: false, loadError: null });
    useWorkspace.getState().reset();
    setDeleteOpen(false);
    toast("Workspace deleted");
    router.replace("/");
    router.refresh();
  }

  function downloadData() {
    const workspace = useWorkspace.getState();
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        company: user.company,
        plan: user.plan,
        settings: user.settings ?? {},
      },
      lists: workspace.lists,
      savedSearches: workspace.saved,
      exports: workspace.exports,
      unlockedContacts: Object.keys(workspace.unlocked),
      activity: workspace.activity,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leadscout-account-data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Download started");
  }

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
              void saveProfile();
            }}
          >
            <div className="row">
              <Avatar name={user.name} large />
              <span className="muted">Your initials are generated from your profile name.</span>
            </div>
            <div className="field">
              <label htmlFor="pn">Full name</label>
              <Input id="pn" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pe">Email</label>
              <Input id="pe" value={user.email} disabled />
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
            <button
              className="btn btn--primary"
              type="submit"
              style={{ justifySelf: "start" }}
              disabled={profileSaving}
            >
              {profileSaving ? "Saving…" : "Save changes"}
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
                void saveWorkspace(true);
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
              <button
                className="btn btn--primary"
                type="submit"
                style={{ justifySelf: "start" }}
                disabled={workspaceSaving}
              >
                {workspaceSaving ? "Saving…" : "Save"}
              </button>
            </form>
          </section>
          <section className="card">
            <div className="card__bd row row--wrap">
              <div className="grow">
                <b>Delete workspace</b>
                <p className="sub">
                  Permanently removes this workspace, its lists, unlocks, saved searches, exports
                  and team members, and deletes your login. Orders and support history are kept
                  without your account reference. Unused credits are not refunded.
                </p>
              </div>
              <button
                className="btn btn--danger"
                type="button"
                onClick={() => {
                  setDeleteText("");
                  setDeleteOpen(true);
                }}
              >
                Delete workspace
              </button>
            </div>
          </section>
        </>
      )}

      {tab === "notif" && (
        <section className="card">
          <div className="card__bd stack" style={{ maxWidth: 560 }}>
            {NOTIF_LABELS.map((label, i) => (
              <Switch
                key={label}
                checked={notif[i]}
                onChange={(v) => setNotif((a) => a.map((x, j) => (j === i ? v : x)))}
                label={label}
              />
            ))}
            <button
              className="btn btn--primary"
              type="button"
              style={{ justifySelf: "start" }}
              disabled={workspaceSaving}
              onClick={() => void saveWorkspace(false)}
            >
              {workspaceSaving ? "Saving…" : "Save preferences"}
            </button>
          </div>
        </section>
      )}

      {tab === "security" && (
        <section className="card">
          <div className="card__bd stack" style={{ maxWidth: 600 }}>
            <MfaPanel required={mfaRequired} />
            <hr className="divider" />
            <div className="row row--wrap">
              <div className="grow">
                <b>Password</b>
                <p className="sub">Change your password from a secure form.</p>
              </div>
              <Link className="btn btn--secondary" href="/update-password">
                Change password
              </Link>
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
                  <b>This browser</b>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    {user.email}
                  </div>
                </div>
                <StatusBadge status="Active" />
              </li>
            </ul>
            <button
              className="btn btn--secondary"
              type="button"
              style={{ justifySelf: "start" }}
              onClick={() => setSignOutOpen(true)}
            >
              <Icon name="logout" />
              Sign out of all devices
            </button>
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
                <p className="sub">Profile, lists, saved searches, exports and activity as JSON.</p>
              </div>
              <button className="btn btn--secondary" type="button" onClick={downloadData}>
                Download JSON
              </button>
            </div>
            <hr className="divider" />
            <div className="row row--wrap">
              <div className="grow">
                <b>Data processing agreement</b>
                <p className="sub">Available on the Business plan.</p>
              </div>
              <Link className="btn btn--secondary" href="/privacy" target="_blank" rel="noopener noreferrer">
                View policy
              </Link>
            </div>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Sign out of all devices?"
        desc="Every browser session for this account will be signed out, including this one."
        ok="Sign out everywhere"
        danger
        onOk={signOutEverywhere}
      />

      <Modal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${user.company}?`}
        ok="Delete workspace"
        danger
        onOk={deleteWorkspace}
      >
        <div className="stack">
          <p className="sub">
            This permanently removes the workspace, lists, saved searches, unlocks, exports and
            team members, and deletes your login account. Orders and support history are retained
            without your account reference. This can&apos;t be undone.
          </p>
          <Field label="Type DELETE to confirm" htmlFor="delete-confirm">
            <Input
              id="delete-confirm"
              autoComplete="off"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}

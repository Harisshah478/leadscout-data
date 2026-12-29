"use client";

import { useState } from "react";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Callout, Field, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import type { AdminUser } from "@/lib/types";
import { useAdmin } from "@/stores/admin";
import { useSession } from "@/stores/session";

const CAPABILITIES = [
  "View customers and users",
  "Adjust workspace credits",
  "Suspend or reactivate workspaces and lock users",
  "Update orders and fulfilment requests",
  "Publish plans and manage coupons",
  "Complete privacy requests and manage flags",
  "Grant or remove platform admin access",
];

export function StaffView() {
  const toast = useToast();
  const users = useAdmin((s) => s.users);
  const setStaff = useAdmin((s) => s.setStaff);
  const selfId = useSession((s) => s.user?.id);
  const [grantOpen, setGrantOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [badEmail, setBadEmail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const remove = removeId ? (users.find((u) => u.id === removeId) ?? null) : null;

  const admins = users.filter((u) => u.platformAdmin);

  async function grant() {
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      setBadEmail(true);
      return;
    }
    setSaving(true);
    const res = await setStaff(clean, true);
    setSaving(false);
    if (!res.ok) {
      toast(res.error ?? "Couldn't grant admin access", { bad: true });
      return;
    }
    setGrantOpen(false);
    toast(`${clean} is now a platform admin`);
  }

  async function revoke(user: AdminUser) {
    const res = await setStaff(user.email, false);
    if (!res.ok) {
      toast(res.error ?? "Couldn't remove admin access", { bad: true });
      return;
    }
    setRemoveId(null);
    toast(`${user.email} is no longer a platform admin`);
  }

  return (
    <>
      <PageHeader
        title="Staff & roles"
        desc="Platform admins and the access granted to their registered accounts."
        actions={
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => {
              setEmail("");
              setBadEmail(false);
              setGrantOpen(true);
            }}
          >
            <Icon name="plus" />
            Grant admin access
          </button>
        }
      />

      <Callout tone="info" icon="help">
        Granular staff roles (Billing, Support, Data ops) are not implemented yet. Every platform
        admin can use the full console, and every admin action re-checks that role on the server.
      </Callout>

      <section className="card">
        <div className="card__hd">
          <h2>Platform admins</h2>
        </div>
        {admins.length ? (
          <ul className="list list--wrap">
            {admins.map((u) => (
              <li key={u.id}>
                <Avatar name={u.name} />
                <div className="grow">
                  <b>
                    {u.name}
                    {u.id === selfId && <span className="muted"> (you)</span>}
                  </b>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    {u.email}
                    {u.orgId ? ` · ${u.org}` : ""}
                  </div>
                </div>
                <span className="badge badge--brand">Platform admin</span>
                <StatusBadge status={u.status} />
                {u.id === selfId ? (
                  <span className="muted" style={{ fontSize: 12.5 }}>
                    Current account
                  </span>
                ) : (
                  <Menu
                    label={`Actions for ${u.name}`}
                    items={[
                      {
                        text: "Remove admin access",
                        icon: "lock",
                        danger: true,
                        run: () => setRemoveId(u.id),
                      },
                    ]}
                  >
                    <button
                      className="btn btn--ghost btn--icon btn--sm"
                      type="button"
                      aria-label={`Actions for ${u.name}`}
                    >
                      <Icon name="dots" />
                    </button>
                  </Menu>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted" style={{ padding: "14px 18px" }}>
            No platform admins found.
          </p>
        )}
      </section>

      <section className="card">
        <div className="card__hd">
          <h2>Platform admin capabilities</h2>
        </div>
        <div className="table-wrap">
          <table className="table table--compact">
            <thead>
              <tr>
                <th>Permission</th>
                <th>Platform admin</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((label) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>
                    <span style={{ color: "var(--ok)" }}>
                      <Icon name="check" size="sm" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={grantOpen}
        onOpenChange={setGrantOpen}
        title="Grant admin access"
        ok={saving ? "Granting…" : "Grant access"}
        onOk={grant}
      >
        <div className="stack">
          <Field
            label="Registered account email"
            htmlFor="se"
            hint="The person must already have a LeadScout account. Email invitations are not connected yet."
          >
            <Input
              id="se"
              type="email"
              aria-invalid={badEmail || undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setBadEmail(false);
              }}
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={remove !== null}
        onOpenChange={(v) => !v && setRemoveId(null)}
        title={remove ? `Remove admin access for ${remove.name}?` : "Remove admin access"}
        desc="Their account stays active, but they will lose access to the admin console and admin RPCs."
        ok="Remove access"
        danger
        onOk={async () => {
          if (remove) await revoke(remove);
        }}
      />
    </>
  );
}

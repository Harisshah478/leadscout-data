"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { ago } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { data } from "@/lib/sample-data";
import type { AdminUser } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

export function UsersView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  useAdmin((s) => s.tick);
  const now = useClientNow();
  const [q, setQ] = useState("");
  const [lockId, setLockId] = useState<string | null>(null);
  const lock = lockId ? (data.adminUsers.find((u) => u.id === lockId) ?? null) : null;

  const rows = data.adminUsers.filter(
    (u) => !q || (u.name + u.email + u.org).toLowerCase().includes(q.toLowerCase()),
  );

  const cols: Col<AdminUser>[] = [
    {
      key: "name",
      label: "User",
      render: (u) => (
        <div className="person">
          <Icon name="user" />
          <div>
            <b>{u.name}</b>
            <span>{u.email}</span>
          </div>
        </div>
      ),
    },
    { key: "org", label: "Workspace", cls: "hide-sm", render: (u) => u.org },
    { key: "role", label: "Role", render: (u) => u.role },
    {
      key: "mfa",
      label: "2FA",
      cls: "hide-sm",
      render: (u) => (u.mfa ? <StatusBadge status="Active" /> : <span className="badge">Off</span>),
    },
    {
      key: "last",
      label: "Last seen",
      cls: "hide-sm",
      render: (u) => ago(Math.floor((now - u.last) / 864e5)),
    },
    { key: "status", label: "Status", render: (u) => <StatusBadge status={u.status} /> },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (u) => (
        <Menu
          label={`Actions for ${u.name}`}
          items={[
            {
              text: "Send password reset",
              icon: "mail",
              run: () => {
                record("sent password reset to " + u.email, "mail");
                toast("Reset sent");
              },
            },
            {
              text: u.mfa ? "Reset 2FA" : "Require 2FA",
              icon: "shield",
              run: () => {
                record((u.mfa ? "reset 2FA for " : "required 2FA for ") + u.email, "shield");
                toast("Done");
              },
            },
            {
              text: "Sign out of all devices",
              icon: "logout",
              run: () => {
                record("revoked sessions for " + u.email, "logout");
                toast("Sessions revoked");
              },
            },
            "-",
            u.status === "Locked" || u.status === "Suspended"
              ? {
                  text: "Unlock account",
                  icon: "refresh",
                  run: () => {
                    u.status = "Active";
                    record("unlocked " + u.email, "refresh");
                    toast("Account unlocked");
                  },
                }
              : {
                  text: "Lock account",
                  icon: "lock",
                  danger: true,
                  run: () => setLockId(u.id),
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
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Users" desc="Everyone with a login, across all workspaces." />
      <section className="card">
        <div style={{ padding: 14 }}>
          <Input
            icon="search"
            aria-label="Search users"
            placeholder="Search name, email or workspace"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <DataTable rows={rows} cols={cols} />
      </section>

      <ConfirmDialog
        open={lock !== null}
        onOpenChange={(v) => !v && setLockId(null)}
        title={lock ? `Lock ${lock.name}?` : "Lock account"}
        desc="They're signed out and can't log in until unlocked."
        ok="Lock account"
        danger
        onOk={() => {
          if (!lock) return;
          const target = data.adminUsers.find((u) => u.id === lock.id);
          if (!target) return;
          target.status = "Locked";
          record("locked " + target.email, "lock");
          setLockId(null);
          toast("Account locked", {
            undo: () => {
              target.status = "Active";
              toast("Account unlocked");
            },
          });
        }}
      />
    </>
  );
}

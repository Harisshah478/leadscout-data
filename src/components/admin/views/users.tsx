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
import type { AdminUser } from "@/lib/types";
import { useAdmin } from "@/stores/admin";
import { useSession } from "@/stores/session";

export function UsersView() {
  const toast = useToast();
  const users = useAdmin((s) => s.users);
  const setUserStatus = useAdmin((s) => s.setUserStatus);
  const selfId = useSession((s) => s.user?.id);
  const [q, setQ] = useState("");
  const [lockId, setLockId] = useState<string | null>(null);
  const lock = lockId ? (users.find((u) => u.id === lockId) ?? null) : null;

  const rows = users.filter(
    (u) => !q || (u.name + u.email + u.org).toLowerCase().includes(q.toLowerCase()),
  );

  async function unlockAccount(u: AdminUser) {
    const res = await setUserStatus(u.id, "Active");
    if (!res.ok) {
      toast(res.error ?? "Couldn't unlock account", { bad: true });
      return;
    }
    toast("Account unlocked");
  }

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
    { key: "status", label: "Status", render: (u) => <StatusBadge status={u.status} /> },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (u) =>
        u.id === selfId ? (
          <span className="muted" style={{ fontSize: 12.5 }}>
            You
          </span>
        ) : (
          <Menu
            label={`Actions for ${u.name}`}
            items={[
              u.status === "Locked" || u.status === "Suspended"
                ? {
                    text: "Unlock account",
                    icon: "refresh",
                    run: () => void unlockAccount(u),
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
      <PageHeader
        title="Users"
        desc="Everyone with a login, across all workspaces. Login accounts can only be locked or unlocked here."
      />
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
        desc="Their profile is marked locked and protected routes are blocked until you unlock it."
        ok="Lock account"
        danger
        onOk={async () => {
          if (!lock) return;
          const res = await setUserStatus(lock.id, "Locked");
          if (!res.ok) {
            toast(res.error ?? "Couldn't lock account", { bad: true });
            return;
          }
          const target = lock;
          setLockId(null);
          toast("Account locked", {
            undo: () => {
              void setUserStatus(target.id, "Active").then((undoRes) => {
                if (!undoRes.ok) {
                  toast(undoRes.error ?? "Couldn't unlock account", { bad: true });
                  return;
                }
                toast("Account unlocked");
              });
            },
          });
        }}
      />
    </>
  );
}

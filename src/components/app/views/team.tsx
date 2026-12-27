"use client";

import Link from "next/link";
import { useState } from "react";
import { useActions } from "@/components/app/actions";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Input, Progress, Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Avatar } from "@/components/ui/avatar";
import { Kpi, Kpis } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { ago, n } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { getPlan, plans } from "@/lib/plans";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";
import type { TeamMember } from "@/lib/types";

const PERMISSIONS: [string, number, number, number, number][] = [
  ["Search and preview", 1, 1, 1, 1],
  ["Unlock contacts (uses credits)", 1, 1, 1, 0],
  ["Export and sync", 1, 1, 1, 0],
  ["Invite and manage people", 1, 1, 0, 0],
  ["Set credit caps", 1, 1, 0, 0],
  ["Billing and plan", 1, 0, 0, 0],
  ["Delete workspace", 1, 0, 0, 0],
];

export function TeamView() {
  const toast = useToast();
  const { done } = useActions();
  const user = useSession((s) => s.user);
  const team = useWorkspace((s) => s.team);
  const plan = getPlan(user?.plan) ?? plans[0];
  const seats = plan.seats || 1;
  const owner: TeamMember = {
    id: user?.id ?? "owner",
    name: user?.name ?? "Workspace owner",
    email: user?.email ?? "",
    role: "Owner",
    cap: null,
    used: 0,
    last: 0,
    status: "Active",
  };
  const members: TeamMember[] = [owner, ...team.filter((m) => m.id !== owner.id)];
  const active = members.length;
  const now = useClientNow();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [emails, setEmails] = useState("");
  const [invRole, setInvRole] = useState("Member");
  const [invCap, setInvCap] = useState(2000);
  const [invErr, setInvErr] = useState(false);
  const [capMember, setCapMember] = useState<TeamMember | null>(null);
  const [capVal, setCapVal] = useState("");
  const [remove, setRemove] = useState<TeamMember | null>(null);

  const cols: Col<TeamMember>[] = [
    {
      key: "name",
      label: "Person",
      render: (m) => (
        <div className="person">
          <Avatar name={m.name} />
          <div>
            <b>
              {m.name}
              {m.id === user?.id && <span className="muted"> (you)</span>}
            </b>
            <span>{m.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (m) =>
        m.role === "Owner" ? (
          <b>Owner</b>
        ) : (
          <Select
            className="input--sm"
            aria-label={`Role for ${m.name}`}
            style={{ width: "auto" }}
            value={m.role}
            onChange={(e) => {
              const old = m.role;
              const next = e.target.value;
              void useWorkspace
                .getState()
                .setRole(m.id, next)
                .then((ok) => {
                  if (!ok) {
                    toast("Couldn't update that role. Try again.", { bad: true });
                    return;
                  }
                  toast(`${m.name} is now ${next}`, {
                    undo: () => {
                      void useWorkspace.getState().setRole(m.id, old);
                    },
                  });
                });
            }}
          >
            <option>Admin</option>
            <option>Member</option>
            <option>Viewer</option>
          </Select>
        ),
    },
    {
      key: "used",
      label: "Credits this month",
      render: (m) => (
        <div style={{ minWidth: 150 }}>
          <div className="row row--between" style={{ fontSize: 12.5 }}>
            <span className="mono">
              {n(m.used)}
              {m.cap != null ? ` / ${n(m.cap)}` : ""}
            </span>
            <button
              className="link-btn"
              type="button"
              style={{ fontSize: 12.5 }}
              onClick={() => {
                setCapMember(m);
                setCapVal(m.cap == null ? "" : String(m.cap));
              }}
            >
              {m.cap == null ? "No cap" : "Edit cap"}
            </button>
          </div>
          {m.cap != null && m.cap > 0 && (
            <Progress
              className={m.used / m.cap > 0.85 ? "progress--warn" : ""}
              style={{ marginTop: 4 }}
              value={Math.min(100, (m.used / m.cap) * 100)}
            />
          )}
        </div>
      ),
    },
    {
      key: "last",
      label: "Last active",
      cls: "hide-sm",
      render: (m) =>
        m.status === "Invited" ? (
          <StatusBadge status="Invited" />
        ) : m.last && now ? (
          ago(Math.floor((now - m.last) / 864e5))
        ) : (
          "—"
        ),
    },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (m) =>
        m.role === "Owner" ? null : (
          <Menu
            label={`More for ${m.name}`}
            items={[
              {
                text: "Remove from workspace",
                icon: "trash",
                danger: true,
                run: () => setRemove(m),
              },
            ]}
          >
            <button
              className="btn btn--ghost btn--icon btn--sm"
              type="button"
              aria-label={`More for ${m.name}`}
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
        title="Team"
        desc="Invite people, set roles and give each person a monthly credit cap."
        actions={
          <button className="btn btn--primary" type="button" onClick={() => setInviteOpen(true)}>
            <Icon name="plus" />
            Invite people
          </button>
        }
      />
      {active >= seats && (
        <Callout tone="warn" icon="users">
          <span>
            You&apos;re using {active} of {seats} seats on {plan.name}.{" "}
            <Link href="/app/billing">Upgrade</Link> to add more people.
          </span>
        </Callout>
      )}
      <Kpis>
        <Kpi label="Seats" value={`${active} / ${seats}`} foot={`${plan.name} plan`} icon="users" />
        <Kpi
          label="Credits used by team"
          value={n(team.reduce((a, m) => a + m.used, 0))}
          foot="this month"
          icon="coins"
        />
        <Kpi
          label="Pending invites"
          value={team.filter((m) => m.status === "Invited").length}
          icon="mail"
        />
        <Kpi label="Workspace owner" value={owner.name} foot="Full access" icon="shield" />
      </Kpis>

      <section className="card">
        <DataTable rows={members} cols={cols} />
      </section>

      <section className="card">
        <div className="card__hd">
          <h2>What each role can do</h2>
        </div>
        <div className="table-wrap">
          <table className="table table--compact">
            <thead>
              <tr>
                <th>Permission</th>
                <th>Owner</th>
                <th>Admin</th>
                <th>Member</th>
                <th>Viewer</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  {r.slice(1).map((v, i) => (
                    <td key={i}>
                      {v ? (
                        <span style={{ color: "var(--ok)" }}>
                          <Icon name="check" size="sm" />
                        </span>
                      ) : (
                        <span className="muted">–</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={!!capMember}
        onOpenChange={(o) => {
          if (!o) setCapMember(null);
        }}
        title={capMember ? `Monthly credit cap for ${capMember.name}` : ""}
        desc="When they hit the cap they can still search and preview, but not unlock."
        ok="Save cap"
        onOk={async () => {
          if (!capMember) return;
          const id = capMember.id;
          const cap = capVal.trim() === "" ? null : Math.max(0, +capVal);
          const ok = await useWorkspace.getState().setCap(id, cap);
          if (!ok) {
            toast("Couldn't update that cap. Try again.", { bad: true });
            return;
          }
          setCapMember(null);
          toast("Cap updated");
        }}
      >
        <div className="field">
          <label htmlFor="cv">Credits per month</label>
          <Input
            id="cv"
            type="number"
            min={0}
            step={100}
            placeholder="No cap"
            value={capVal}
            onChange={(e) => setCapVal(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!remove}
        onOpenChange={(o) => {
          if (!o) setRemove(null);
        }}
        title={remove ? `Remove ${remove.name}?` : ""}
        desc="They lose access immediately. Lists they created stay in the workspace."
        ok="Remove"
        danger
        onOk={async () => {
          if (!remove) return;
          const removed = await useWorkspace.getState().removeMember(remove.id);
          if (!removed) {
            toast("Couldn't remove that person. Try again.", { bad: true });
            return;
          }
          setRemove(null);
          toast(`${removed.name} removed`, {
            undo: () => {
              void useWorkspace.getState().restoreMember(removed);
            },
          });
        }}
      />

      <Modal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Invite people"
        desc={`Record invites for ${user?.company ?? "your workspace"}. They'll appear as invited until they join.`}
        ok="Send invites"
        onOk={async () => {
          const em = emails.split(/[\s,;]+/).filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x));
          if (!em.length) {
            setInvErr(true);
            toast("Add at least one valid email", { bad: true });
            return;
          }
          const added = await useWorkspace.getState().addTeamMembers(
            em.map((x) => ({
              name: x
                .split("@")[0]
                .replace(/[._]/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase()),
              email: x,
              role: invRole,
              cap: +invCap || null,
            })),
          );
          if (!added) {
            toast("Couldn't save those invites. Try again.", { bad: true });
            return;
          }
          done("invite");
          useWorkspace
            .getState()
            .log(`Invited ${em.length} teammate${em.length > 1 ? "s" : ""}`, "users");
          setInviteOpen(false);
          setEmails("");
          setInvErr(false);
          toast(`Added ${em.length} invite${em.length > 1 ? "s" : ""}`);
        }}
      >
        <div className="stack">
          <div className="field">
            <label htmlFor="ie">Emails</label>
            <textarea
              className="textarea"
              id="ie"
              placeholder="ali@company.com, sara@company.com"
              aria-invalid={invErr || undefined}
              value={emails}
              onChange={(e) => {
                setEmails(e.target.value);
                setInvErr(false);
              }}
            />
            <span className="hint">Separate with commas or new lines.</span>
          </div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="ir">Role</label>
              <Select id="ir" value={invRole} onChange={(e) => setInvRole(e.target.value)}>
                <option>Member</option>
                <option>Admin</option>
                <option>Viewer</option>
              </Select>
            </div>
            <div className="field">
              <label htmlFor="ic">Monthly credit cap</label>
              <Input
                id="ic"
                type="number"
                min={0}
                step={100}
                value={invCap}
                onChange={(e) => setInvCap(Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

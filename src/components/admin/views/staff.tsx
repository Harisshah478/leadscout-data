"use client";

import { useState } from "react";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Field, Input, Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { ago } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { useAdmin } from "@/stores/admin";

const TEAM: [string, string, number][] = [
  ["Haris Shah", "Super admin", 0],
  ["Ayesha Malik", "Billing", 1],
  ["Bilal Ahmed", "Support", 0],
  ["Sana Qureshi", "Data ops", 2],
];

const PERMS: [string, number, number, number, number][] = [
  ["View customers", 1, 1, 1, 1],
  ["Adjust credits", 1, 1, 1, 0],
  ["Refund payments", 1, 1, 0, 0],
  ["Edit plans & coupons", 1, 1, 0, 0],
  ["Suspend workspaces", 1, 0, 0, 0],
  ["Complete privacy requests", 1, 0, 1, 1],
  ["Manage data sources", 1, 0, 0, 1],
  ["Platform settings", 1, 0, 0, 0],
];

export function StaffView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  const now = useClientNow();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Support");
  const [badEmail, setBadEmail] = useState(false);

  return (
    <>
      <PageHeader
        title="Staff & roles"
        desc="Who can do what in this console. Least privilege by default."
        actions={
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => {
              setEmail("");
              setRole("Support");
              setBadEmail(false);
              setInviteOpen(true);
            }}
          >
            <Icon name="plus" />
            Invite staff
          </button>
        }
      />

      <section className="card">
        <ul className="list">
          {TEAM.map(([name, staffRole, last]) => (
            <li key={name}>
              <Avatar name={name} />
              <div className="grow">
                <b>{name}</b>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  Last active {ago(Math.floor((now - last) / 864e5))}
                </div>
              </div>
              <span className="badge badge--brand">{staffRole}</span>
              <StatusBadge status="Active" />
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <div className="card__hd">
          <h2>Permissions</h2>
        </div>
        <div className="table-wrap">
          <table className="table table--compact">
            <thead>
              <tr>
                <th>Permission</th>
                <th>Super admin</th>
                <th>Billing</th>
                <th>Support</th>
                <th>Data ops</th>
              </tr>
            </thead>
            <tbody>
              {PERMS.map(([label, ...vals]) => (
                <tr key={label}>
                  <td>{label}</td>
                  {vals.map((v, i) => (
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
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Invite staff member"
        ok="Send invite"
        onOk={() => {
          const clean = email.trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
            setBadEmail(true);
            return;
          }
          record(`invited ${clean} as ${role}`, "users");
          setInviteOpen(false);
          toast("Invite sent");
        }}
      >
        <div className="stack">
          <Field label="Work email" htmlFor="se">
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
          <Field label="Role" htmlFor="sr">
            <Select id="sr" value={role} onChange={(e) => setRole(e.target.value)}>
              <option>Support</option>
              <option>Billing</option>
              <option>Data ops</option>
              <option>Super admin</option>
            </Select>
          </Field>
          <p className="hint">Staff must turn on two-factor before their first sign-in.</p>
        </div>
      </Modal>
    </>
  );
}

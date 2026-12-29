"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Drawer } from "@/components/overlays/drawer";
import { Menu } from "@/components/overlays/menu";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Kpi, Kpis } from "@/components/ui/card";
import { Field, Input, Progress, Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { downloadCsv, quote } from "@/lib/csv";
import { date, n, rs } from "@/lib/format";
import type { Org } from "@/lib/types";
import { useSearchParam } from "@/lib/query";
import { useAdmin } from "@/stores/admin";

const STATUSES = ["Active", "Past due", "Suspended"];
const REASONS = ["Bounce refund", "Goodwill", "Payment reconciled", "Correction"];

export function CustomersView() {
  const router = useRouter();
  const toast = useToast();
  const orgs = useAdmin((s) => s.orgs);
  const users = useAdmin((s) => s.users);
  const plans = useAdmin((s) => s.plans);
  const adjustCredits = useAdmin((s) => s.adjustCredits);
  const setOrgStatus = useAdmin((s) => s.setOrgStatus);
  const initialStatus = useSearchParam("status");

  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? (orgs.find((o) => o.id === selectedId) ?? null) : null;
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [change, setChange] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  const [badField, setBadField] = useState<"ca" | "cn" | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [badSuspend, setBadSuspend] = useState(false);

  const planOptions = Array.from(new Set([...plans.map((p) => p.name), ...orgs.map((o) => o.plan)]));

  const rows = orgs.filter(
    (o) =>
      (!q || (o.name + " " + o.owner).toLowerCase().includes(q.toLowerCase())) &&
      (!plan || o.plan === plan) &&
      (!status || o.status === status),
  );
  const members = selected ? users.filter((u) => u.orgId === selected.id) : [];

  function exportCsv() {
    const lines = [
      ["Workspace", "Owner", "Plan", "MRR", "Credits", "Used 30d", "Country", "Status", "Signed up"]
        .map(quote)
        .join(","),
      ...rows.map((o) =>
        [
          o.name,
          o.owner,
          o.plan,
          o.mrr,
          o.credits,
          o.used30,
          o.country,
          o.status,
          o.signup ? new Date(o.signup).toISOString() : "",
        ]
          .map(quote)
          .join(","),
      ),
    ];
    downloadCsv("leadscout-customers.csv", "\ufeff" + lines.join("\r\n"));
    toast(`${rows.length} workspace${rows.length === 1 ? "" : "s"} exported`);
  }

  const cols: Col<Org>[] = [
    {
      key: "name",
      label: "Workspace",
      render: (o) => (
        <div className="person">
          <Avatar name={o.name} square />
          <div>
            <b>{o.name}</b>
            <span>{o.owner}</span>
          </div>
        </div>
      ),
    },
    {
      key: "plan",
      label: "Plan",
      render: (o) => (
        <span
          className={[
            "badge",
            o.plan === "Business" ? "badge--info" : o.plan === "Growth" ? "badge--brand" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {o.plan}
        </span>
      ),
    },
    {
      key: "mrr",
      label: "MRR",
      cls: "c-num",
      render: (o) =>
        o.mrr ? <span className="num">{rs(o.mrr)}</span> : <span className="muted">–</span>,
    },
    {
      key: "credits",
      label: "Credits",
      cls: "c-num hide-sm",
      render: (o) => <span className="num">{n(o.credits)}</span>,
    },
    {
      key: "used30",
      label: "Used 30d",
      cls: "c-num hide-sm hide-md",
      render: (o) => <span className="num">{n(o.used30)}</span>,
    },
    {
      key: "health",
      label: "Health",
      cls: "hide-sm hide-md",
      render: (o) => (
        <Progress
          value={o.health}
          tone={o.health < 40 ? "warn" : "ok"}
          width={70}
          title={`${o.health}`}
        />
      ),
    },
    { key: "country", label: "Country", cls: "hide-sm hide-md", render: (o) => o.country },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Customers"
        desc="Every workspace on LeadScout. Click one to manage it."
        actions={
          <button className="btn btn--secondary" type="button" onClick={exportCsv}>
            <Icon name="download" />
            Export CSV
          </button>
        }
      />

      <section className="card">
        <div className="row row--wrap" style={{ padding: 14, gap: 10 }}>
          <Input
            className="grow"
            style={{ minWidth: 200 }}
            icon="search"
            aria-label="Search customers"
            placeholder="Search workspace or owner"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Select
            style={{ width: "auto" }}
            aria-label="Plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          >
            <option value="">All plans</option>
            {planOptions.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Select
            style={{ width: "auto" }}
            aria-label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Any status</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </div>
        <DataTable
          rows={rows}
          cols={cols}
          initialSort="mrr"
          initialDir={-1}
          onRow={setSelectedId}
        />
      </section>

      <Drawer
        open={selected !== null}
        onOpenChange={(v) => !v && setSelectedId(null)}
        label={selected?.name ?? "Workspace"}
        head={
          selected && (
            <div className="row">
              <Avatar name={selected.name} square large />
              <div>
                <h2 style={{ fontSize: 17 }}>{selected.name}</h2>
                <p className="muted">
                  {selected.plan} · {selected.country} · <StatusBadge status={selected.status} />
                </p>
              </div>
            </div>
          )
        }
        foot={
          selected && (
            <>
              <button
                className="btn btn--primary grow"
                type="button"
                onClick={() => {
                  setChange("");
                  setReason(REASONS[0]);
                  setNote("");
                  setBadField(null);
                  setAdjustOpen(true);
                }}
              >
                <Icon name="coins" />
                Adjust credits
              </button>
              <Menu
                label="More actions"
                items={[
                  {
                    text: "View plans & pricing",
                    icon: "tag",
                    run: () => router.push("/admin/plans"),
                  },
                  "-",
                  selected.status === "Suspended"
                    ? {
                        text: "Reactivate workspace",
                        icon: "refresh",
                        run: () => {
                          void setOrgStatus(selected.id, "Active").then((res) => {
                            if (!res.ok) {
                              toast(res.error ?? "Couldn't reactivate workspace", { bad: true });
                              return;
                            }
                            toast(selected.name + " reactivated");
                          });
                        },
                      }
                    : {
                        text: "Suspend workspace",
                        icon: "lock",
                        danger: true,
                        run: () => {
                          setSuspendReason("");
                          setBadSuspend(false);
                          setSuspendOpen(true);
                        },
                      },
                ]}
              >
                <button className="btn btn--secondary" type="button" aria-label="More actions">
                  <Icon name="dots" />
                </button>
              </Menu>
            </>
          )
        }
      >
        {selected && (
          <>
            <Kpis>
              <Kpi label="Credits" value={n(selected.credits)} />
              <Kpi label="MRR" value={rs(selected.mrr)} />
            </Kpis>
            <div>
              {[
                ["Owner", selected.owner],
                ["Seats", String(selected.seats)],
                ["Used (30 days)", n(selected.used30) + " credits"],
                ["Signed up", selected.signup ? date(selected.signup) : "—"],
                ["Pays with", selected.pay],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="row row--between"
                  style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }}
                >
                  <span className="muted">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
              <div
                className="row row--between"
                style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }}
              >
                <span className="muted">Health score</span>
                <span className="row">
                  <Progress
                    value={selected.health}
                    tone={selected.health < 40 ? "warn" : "ok"}
                    width={80}
                  />
                  <b className="mono">{selected.health}</b>
                </span>
              </div>
            </div>
            <h3 style={{ fontSize: 13, margin: "18px 0 6px" }}>Members</h3>
            {members.length ? (
              <ul
                className="list"
                style={{ border: "1px solid var(--line)", borderRadius: "var(--r)" }}
              >
                {members.map((u) => (
                  <li key={u.id}>
                    <Avatar name={u.name} />
                    <div className="grow">
                      <b>{u.name}</b>
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        {u.email}
                      </div>
                    </div>
                    {u.role}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">
                No member profile is linked to this workspace yet.
              </p>
            )}
          </>
        )}
      </Drawer>

      <Modal
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        title={selected ? `Adjust credits for ${selected.name}` : "Adjust credits"}
        desc={
          selected
            ? `Current balance: ${n(selected.credits)}. Every adjustment is logged with your name and reason.`
            : undefined
        }
        ok="Apply"
        onOk={async () => {
          if (!selected) return;
          const v = parseInt(change, 10);
          const clean = note.trim();
          if (!v) {
            setBadField("ca");
            return;
          }
          if (!clean) {
            setBadField("cn");
            return;
          }
          if (selected.credits + v < 0) {
            toast("That would make the balance negative", { bad: true });
            return;
          }
          const res = await adjustCredits(selected.id, v, reason, clean);
          if (!res.ok) {
            toast(res.error ?? "Couldn't adjust credits", { bad: true });
            return;
          }
          setAdjustOpen(false);
          setSelectedId(null);
          toast(`Balance adjusted by ${v > 0 ? "+" : ""}${v}`);
        }}
      >
        <div className="stack">
          <div className="grid-2">
            <Field label="Change" htmlFor="ca">
              <Input
                id="ca"
                type="number"
                step={1}
                placeholder="e.g. 50 or -20"
                aria-invalid={badField === "ca" || undefined}
                value={change}
                onChange={(e) => {
                  setChange(e.target.value);
                  setBadField(null);
                }}
              />
            </Field>
            <Field label="Reason" htmlFor="cr">
              <Select id="cr" value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Note (required)" htmlFor="cn">
            <Input
              id="cn"
              placeholder="e.g. Ticket T-3021"
              aria-invalid={badField === "cn" || undefined}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setBadField(null);
              }}
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
        title={selected ? `Suspend ${selected.name}?` : "Suspend workspace"}
        desc="Members can't use credits or access workspace features until you reactivate."
        ok="Suspend"
        danger
        onOk={async () => {
          if (!selected) return;
          const clean = suspendReason.trim();
          if (!clean) {
            setBadSuspend(true);
            return;
          }
          const res = await setOrgStatus(selected.id, "Suspended", clean);
          if (!res.ok) {
            toast(res.error ?? "Couldn't suspend workspace", { bad: true });
            return;
          }
          setSuspendOpen(false);
          setSelectedId(null);
          toast(selected.name + " suspended");
        }}
      >
        <Field label="Reason (shown in audit log)" htmlFor="sr">
          <Input
            id="sr"
            aria-invalid={badSuspend || undefined}
            value={suspendReason}
            onChange={(e) => {
              setSuspendReason(e.target.value);
              setBadSuspend(false);
            }}
          />
        </Field>
      </Modal>
    </>
  );
}

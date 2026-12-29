"use client";

import { useState } from "react";
import { Drawer } from "@/components/overlays/drawer";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Field, Textarea } from "@/components/ui/form";
import { Kpi, Kpis } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import type { Ticket } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

const MACROS = [
  {
    label: "Bounce refund",
    text: "Hi, thanks for flagging this. I've checked the bounced contacts against our refund policy and applied the eligible credits to your balance.",
  },
  {
    label: "How to add a teammate",
    text: "Hi, you can invite a teammate from Team in your workspace, then set their role and monthly credit cap.",
  },
  {
    label: "Payment reconciliation",
    text: "Hi, thanks for the payment reference. I'm checking the transaction and will confirm the credit once it is reconciled.",
  },
  {
    label: "Invoice with NTN",
    text: "Hi, please add your legal name, NTN and billing address under Billing → Tax details so invoices include them.",
  },
];

export function SupportView() {
  const toast = useToast();
  const tickets = useAdmin((s) => s.tickets);
  const updateTicket = useAdmin((s) => s.updateTicket);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? (tickets.find((t) => t.id === selectedId) ?? null) : null;
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState<"Solved" | "Pending" | null>(null);

  const cols: Col<Ticket>[] = [
    { key: "id", label: "Ticket", render: (t) => <span className="mono">{t.id}</span> },
    {
      key: "subject",
      label: "Subject",
      render: (t) => (
        <>
          <b style={{ fontWeight: 550 }}>{t.subject}</b>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {t.org}
          </div>
        </>
      ),
    },
    {
      key: "tag",
      label: "Tag",
      cls: "hide-sm",
      render: (t) => <span className="badge">{t.tag}</span>,
    },
    { key: "pri", label: "Priority", render: (t) => <StatusBadge status={t.pri} /> },
    {
      key: "age",
      label: "Age",
      cls: "hide-sm",
      render: (t) => (t.age < 24 ? t.age + "h" : Math.round(t.age / 24) + "d"),
    },
    { key: "status", label: "Status", render: (t) => <StatusBadge status={t.status} /> },
  ];

  async function saveReply(status: "Solved" | "Pending") {
    if (!selected) return;
    setSaving(status);
    const res = await updateTicket(selected.id, status, reply.trim() || undefined);
    setSaving(null);
    if (!res.ok) {
      toast(res.error ?? "Couldn't update the ticket", { bad: true });
      return;
    }
    setSelectedId(null);
    toast(
      status === "Solved"
        ? "Ticket marked solved. The customer can see your reply."
        : "Reply sent to the customer's Support page. Ticket kept pending.",
    );
  }

  return (
    <>
      <PageHeader
        title="Support inbox"
        desc="Customer tickets. Customers read your reply on their Support page; no email is sent yet."
      />
      <Kpis>
        <Kpi
          label="Open"
          value={tickets.filter((t) => t.status === "Open").length}
          icon="inbox"
        />
        <Kpi
          label="Pending"
          value={tickets.filter((t) => t.status === "Pending").length}
          icon="clock"
        />
        <Kpi
          label="Urgent & high"
          value={
            tickets.filter(
              (t) => t.status !== "Solved" && (t.pri === "Urgent" || t.pri === "High"),
            ).length
          }
          foot="unresolved"
          icon="flag"
        />
        <Kpi
          label="Solved"
          value={tickets.filter((t) => t.status === "Solved").length}
          icon="check"
        />
      </Kpis>

      <section className="card">
        <DataTable
          rows={tickets}
          cols={cols}
          onRow={(id) => {
            const ticket = tickets.find((t) => t.id === id);
            setSelectedId(id);
            setReply(ticket?.reply ?? "");
          }}
        />
      </section>

      <Drawer
        open={selected !== null}
        onOpenChange={(v) => !v && setSelectedId(null)}
        label={selected?.subject ?? "Ticket"}
        head={
          selected && (
            <>
              <p className="mono muted">
                {selected.id} · {selected.org}
              </p>
              <h2 style={{ fontSize: 17 }}>{selected.subject}</h2>
            </>
          )
        }
        foot={
          selected && (
            <>
              <button
                className="btn btn--primary grow"
                type="button"
                disabled={saving !== null}
                onClick={() => void saveReply("Solved")}
              >
                {saving === "Solved" ? "Saving…" : "Save reply & solve"}
              </button>
              <button
                className="btn btn--secondary"
                type="button"
                disabled={saving !== null}
                onClick={() => void saveReply("Pending")}
              >
                {saving === "Pending" ? "Saving…" : "Save, keep pending"}
              </button>
            </>
          )
        }
      >
        {selected && (
          <>
            <div className="row row--wrap" style={{ marginBottom: 14 }}>
              <StatusBadge status={selected.pri} />
              <StatusBadge status={selected.status} />
              <span className="badge">{selected.tag}</span>
            </div>
            {selected.message && (
              <p style={{ whiteSpace: "pre-wrap", marginBottom: 14 }}>{selected.message}</p>
            )}
            {selected.reply && (
              <Callout style={{ marginBottom: 14 }}>
                <b>Last saved reply:</b> {selected.reply}
              </Callout>
            )}
            <Field label="Reply to the customer" htmlFor="rp">
              <Textarea
                id="rp"
                placeholder="Write a reply to save on this ticket…"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
              />
            </Field>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              <Menu
                align="start"
                label="Insert macro"
                items={MACROS.map((m) => ({
                  text: m.label,
                  icon: "file" as const,
                  run: () => setReply((prev) => (prev ? prev + "\n\n" + m.text : m.text)),
                }))}
              >
                <button className="btn btn--secondary btn--sm" type="button">
                  Insert macro
                </button>
              </Menu>
              <span className="hint">The customer sees this on their Support page. No email is sent.</span>
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}

"use client";

import { useState } from "react";
import { Drawer } from "@/components/overlays/drawer";
import { Menu } from "@/components/overlays/menu";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Field, Textarea } from "@/components/ui/form";
import { Kpi, Kpis } from "@/components/ui/card";
import { Delta, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { data } from "@/lib/sample-data";
import type { Ticket } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

const MACROS = [
  "Bounce refund",
  "How to add a teammate",
  "JazzCash reconciliation",
  "Invoice with NTN",
];

const REPLY =
  "Hi, thanks for flagging this. I've returned the credits for the bounced emails to your balance and queued those contacts for re-verification.";

export function SupportView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  useAdmin((s) => s.tick);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? (data.tickets.find((t) => t.id === selectedId) ?? null) : null;
  const [reply, setReply] = useState(REPLY);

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

  return (
    <>
      <PageHeader
        title="Support inbox"
        desc="Customer tickets. Target: first reply within 4 business hours."
      />
      <Kpis>
        <Kpi
          label="Open"
          value={data.tickets.filter((t) => t.status === "Open").length}
          icon="inbox"
        />
        <Kpi
          label="First reply (median)"
          value="1h 52m"
          foot={<Delta value={-8} goodUp={false} />}
          icon="clock"
        />
        <Kpi label="CSAT" value="94%" foot="last 30 days" icon="star" />
        <Kpi
          label="Refund requests"
          value={data.tickets.filter((t) => t.tag === "Refund").length}
          foot="bounce-backs"
          icon="refresh"
        />
      </Kpis>

      <section className="card">
        <DataTable
          rows={data.tickets}
          cols={cols}
          onRow={(id) => {
            setSelectedId(id);
            setReply(REPLY);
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
                onClick={() => {
                  const tk = data.tickets.find((x) => x.id === selected.id);
                  if (!tk) return;
                  tk.status = "Solved";
                  record("replied to and solved " + tk.id, "inbox");
                  setSelectedId(null);
                  toast("Reply sent. Ticket solved.");
                }}
              >
                Send and solve
              </button>
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => {
                  const tk = data.tickets.find((x) => x.id === selected.id);
                  if (!tk) return;
                  tk.status = "Pending";
                  setSelectedId(null);
                  toast("Reply sent");
                }}
              >
                Send, keep pending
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
            <Callout style={{ marginBottom: 14 }}>
              Hi, I unlocked contacts yesterday and some emails bounced. Can I get the credits back?
              Thanks.
            </Callout>
            <Field label="Reply" htmlFor="rp">
              <Textarea id="rp" value={reply} onChange={(e) => setReply(e.target.value)} />
            </Field>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              <Menu
                align="start"
                label="Insert macro"
                items={MACROS.map((m) => ({
                  text: m,
                  icon: "file" as const,
                  run: () => toast(`Macro “${m}” inserted`),
                }))}
              >
                <button className="btn btn--secondary btn--sm" type="button">
                  Insert macro
                </button>
              </Menu>
              <button
                className="btn btn--secondary btn--sm"
                type="button"
                onClick={() => {
                  record(`refunded 6 credits to ${selected.org} for ${selected.id}`, "coins");
                  toast(`6 credits returned to ${selected.org}`);
                }}
              >
                Refund 6 credits
              </button>
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}

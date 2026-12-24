"use client";

import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Progress, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n } from "@/lib/format";
import { data } from "@/lib/sample-data";
import type { FulfilmentRequest } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

const FLOW = ["Queued", "Sourcing", "Verifying", "QA review", "Delivered"];
const STEPS = [0, 40, 75, 95, 100];
const OWNERS = ["Unassigned", "Data team A", "Data team B"];

export function RequestsView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  useAdmin((s) => s.tick);

  const cols: Col<FulfilmentRequest>[] = [
    {
      key: "id",
      label: "Request",
      render: (r) => (
        <>
          <span className="mono">{r.id}</span>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {r.org}
          </div>
        </>
      ),
    },
    {
      key: "what",
      label: "Audience",
      render: (r) => <span style={{ display: "block", maxWidth: 340 }}>{r.what}</span>,
    },
    {
      key: "count",
      label: "Size",
      cls: "c-num hide-sm",
      render: (r) => <span className="num">{n(r.count)}</span>,
    },
    {
      key: "due",
      label: "Due",
      cls: "hide-sm",
      render: (r) =>
        r.due < 0 ? (
          <span className="muted">done</span>
        ) : r.due === 0 ? (
          <span className="badge badge--bad">Today</span>
        ) : (
          "in " + r.due + "d"
        ),
    },
    {
      key: "owner",
      label: "Owner",
      cls: "hide-sm",
      render: (r) => (
        <Select
          className="input--sm"
          style={{ width: "auto" }}
          aria-label={`Owner for ${r.id}`}
          value={r.owner}
          onChange={(e) => {
            r.owner = e.target.value;
            record(`assigned ${r.id} to ${r.owner}`, "user");
            toast("Assigned to " + r.owner);
          }}
        >
          {OWNERS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
      ),
    },
    {
      key: "progress",
      label: "Progress",
      render: (r) => (
        <div style={{ minWidth: 110 }}>
          <StatusBadge status={r.status} />
          <Progress value={r.progress} style={{ marginTop: 6 }} />
        </div>
      ),
    },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (r) =>
        r.status === "Delivered" ? null : (
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => {
              const i = FLOW.indexOf(r.status);
              const next = Math.min(FLOW.length - 1, i + 1);
              r.status = FLOW[next];
              r.progress = STEPS[next];
              if (r.status === "Delivered") r.due = -1;
              record(`moved ${r.id} to ${r.status}`, "inbox");
              toast(
                r.id + " → " + r.status + (r.status === "Delivered" ? ". Customer notified." : ""),
              );
            }}
          >
            Advance
          </button>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Done-for-you queue"
        desc="Custom list orders from customers. Promise: delivered in 1–2 business days."
      />
      <section className="card">
        <DataTable rows={data.requests} cols={cols} />
      </section>
    </>
  );
}

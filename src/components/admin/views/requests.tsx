"use client";

import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Progress, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n } from "@/lib/format";
import type { FulfilmentRequest } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

const FLOW = ["New", "Queued", "Sourcing", "Verifying", "QA review", "Delivered"];
const STEPS = [0, 10, 40, 75, 95, 100];
const OWNERS = ["Unassigned", "Data team A", "Data team B"];

export function RequestsView() {
  const toast = useToast();
  const requests = useAdmin((s) => s.requests);
  const updateRequest = useAdmin((s) => s.updateRequest);

  async function assign(r: FulfilmentRequest, owner: string) {
    const res = await updateRequest(r.id, { owner });
    if (!res.ok) {
      toast(res.error ?? "Couldn't assign request", { bad: true });
      return;
    }
    toast("Assigned to " + owner);
  }

  async function advance(r: FulfilmentRequest) {
    const i = Math.max(0, FLOW.indexOf(r.status));
    const nextIndex = Math.min(FLOW.length - 1, i + 1);
    const next = FLOW[nextIndex];
    const res = await updateRequest(r.id, {
      status: next,
      progress: STEPS[nextIndex],
    });
    if (!res.ok) {
      toast(res.error ?? "Couldn't advance request", { bad: true });
      return;
    }
    toast(`${r.id} moved to ${next}`);
  }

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
        r.status === "Delivered" ? (
          <span className="muted">done</span>
        ) : r.due < 0 ? (
          <span className="badge badge--bad">Overdue {-r.due}d</span>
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
          value={OWNERS.includes(r.owner) ? r.owner : "Unassigned"}
          onChange={(e) => void assign(r, e.target.value)}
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
            onClick={() => void advance(r)}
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
        desc="Custom list orders from customers. Promise: delivered in 1–2 business days. Status changes are saved to the request."
      />
      <section className="card">
        <DataTable rows={requests} cols={cols} />
      </section>
    </>
  );
}

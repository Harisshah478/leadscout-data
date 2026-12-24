"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { data } from "@/lib/sample-data";
import type { PrivacyRequest } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

export function PrivacyView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  useAdmin((s) => s.tick);
  const [targetId, setTargetId] = useState<string | null>(null);
  const target = targetId ? (data.privacy.find((r) => r.id === targetId) ?? null) : null;

  const desc =
    target?.type === "Deletion"
      ? "Deletes the record and adds it to the suppression list. This can't be undone."
      : target?.type === "Opt-out"
        ? "Suppresses this person across all workspaces."
        : "Emails the person a copy of the data we hold.";

  const cols: Col<PrivacyRequest>[] = [
    { key: "id", label: "Request", render: (r) => <span className="mono">{r.id}</span> },
    { key: "type", label: "Type", render: (r) => r.type },
    { key: "who", label: "Person", render: (r) => <span className="mono">{r.who}</span> },
    {
      key: "due",
      label: "Due",
      render: (r) =>
        r.status === "Done" ? (
          <span className="muted">–</span>
        ) : (
          <span className={r.due < 7 ? "badge badge--bad" : undefined}>{r.due} days</span>
        ),
    },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "x",
      label: "",
      sortable: false,
      cls: "c-num",
      render: (r) =>
        r.status === "Done" ? null : (
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => setTargetId(r.id)}
          >
            Complete
          </button>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Privacy requests"
        desc="Opt-outs, access and deletion requests from people in the database. Respond within 30 days."
      />
      <Callout tone="info" icon="shield">
        Completing an opt-out suppresses the email and phone across every workspace and future
        imports.
      </Callout>
      <section className="card">
        <DataTable rows={data.privacy} cols={cols} />
      </section>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(v) => !v && setTargetId(null)}
        title={target ? `Complete ${target.id}?` : "Complete request"}
        desc={desc}
        ok="Complete request"
        danger={target?.type === "Deletion"}
        onOk={() => {
          if (!target) return;
          const r = data.privacy.find((x) => x.id === target.id);
          if (!r) return;
          r.status = "Done";
          record(`completed ${r.type.toLowerCase()} ${r.id}`, "shield");
          setTargetId(null);
          toast(r.id + " completed. Requester notified.");
        }}
      />
    </>
  );
}

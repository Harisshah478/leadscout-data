"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import type { PrivacyRequest } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

export function PrivacyView() {
  const toast = useToast();
  const privacy = useAdmin((s) => s.privacy);
  const completePrivacy = useAdmin((s) => s.completePrivacy);
  const [targetId, setTargetId] = useState<string | null>(null);
  const target = targetId ? (privacy.find((r) => r.id === targetId) ?? null) : null;

  const desc =
    target?.type === "Deletion"
      ? "Deletes matching people records, removes them from customer lists and unlocks, and adds the email to the suppression list. This can't be undone."
      : target?.type === "Opt-out"
        ? "Adds the email to the suppression list and clears email and phone fields on matching people across all workspaces."
        : target?.type === "Correction"
          ? "This only closes the request. Correct the record first, then mark it done here."
          : "Email delivery is not connected yet. Send the account data manually, then mark this request done here.";

  const cols: Col<PrivacyRequest>[] = [
    { key: "id", label: "Request", render: (r) => <span className="mono">{r.id}</span> },
    { key: "type", label: "Type", render: (r) => r.type },
    { key: "who", label: "Person", render: (r) => (
        <>
          <span className="mono">{r.who}</span>
          {r.note && (
            <div className="muted" style={{ fontSize: 12.5 }}>
              {r.note}
            </div>
          )}
        </>
      ),
    },
    {
      key: "due",
      label: "Due",
      render: (r) =>
        r.status === "Done" ? (
          <span className="muted">–</span>
        ) : r.due < 0 ? (
          <span className="badge badge--bad">Overdue</span>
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
        Completing an opt-out or deletion suppresses the email across every workspace and future
        imports. Access requests need to be sent manually until email delivery is connected.
      </Callout>
      <section className="card">
        <DataTable rows={privacy} cols={cols} />
      </section>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(v) => !v && setTargetId(null)}
        title={target ? `Complete ${target.id}?` : "Complete request"}
        desc={desc}
        ok="Complete request"
        danger={target?.type === "Deletion"}
        onOk={async () => {
          if (!target) return;
          const res = await completePrivacy(target.id);
          if (!res.ok) {
            toast(res.error ?? "Couldn't complete request", { bad: true });
            return;
          }
          setTargetId(null);
          toast(target.id + " marked done");
        }}
      />
    </>
  );
}

"use client";

import { useToast } from "@/components/overlays/toast";
import { Icon, type IconName } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { downloadCsv, quote } from "@/lib/csv";
import { useAdmin } from "@/stores/admin";

export function AuditView() {
  const toast = useToast();
  const audit = useAdmin((s) => s.audit);

  function exportAudit() {
    const lines = [
      ["When", "Who", "Action", "At"].map(quote).join(","),
      ...audit.map((a) =>
        [
          a.when,
          a.who,
          a.what,
          a.at ? new Date(a.at).toISOString() : "",
        ]
          .map(quote)
          .join(","),
      ),
    ];
    downloadCsv("leadscout-audit-log.csv", "\ufeff" + lines.join("\r\n"));
    toast(`${audit.length} audit entr${audit.length === 1 ? "y" : "ies"} exported`);
  }

  return (
    <>
      <PageHeader
        title="Audit log"
        desc="Every recorded staff and system action. Read-only."
        actions={
          <button className="btn btn--secondary" type="button" onClick={exportAudit}>
            <Icon name="download" />
            Export CSV
          </button>
        }
      />
      <section className="card">
        {audit.length ? (
          <ul className="list">
            {audit.map((a, i) => (
              <li key={a.at ? `${a.at}-${i}` : i}>
                <span
                  className="avatar avatar--sq"
                  style={{ background: "var(--surface-2)", color: "var(--text-2)" }}
                >
                  <Icon name={(a.icon || "edit") as IconName} size="sm" />
                </span>
                <div className="grow">
                  <b>{a.who}</b> {a.what}
                </div>
                <span className="muted" style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>
                  {a.when}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted" style={{ padding: "14px 18px" }}>
            No admin activity has been recorded yet.
          </p>
        )}
      </section>
    </>
  );
}

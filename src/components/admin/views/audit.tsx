"use client";

import { useToast } from "@/components/overlays/toast";
import { Icon, type IconName } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { useAdmin } from "@/stores/admin";

export function AuditView() {
  const toast = useToast();
  const audit = useAdmin((s) => s.audit);

  return (
    <>
      <PageHeader
        title="Audit log"
        desc="Every staff and system action. Read-only, kept for 2 years."
        actions={
          <button
            className="btn btn--secondary"
            type="button"
            onClick={() => toast("Audit export queued")}
          >
            <Icon name="download" />
            Export
          </button>
        }
      />
      <section className="card">
        <ul className="list">
          {audit.map((a, i) => (
            <li key={i}>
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
      </section>
    </>
  );
}

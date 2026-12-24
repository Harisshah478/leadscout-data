"use client";

import { useToast } from "@/components/overlays/toast";
import { Icon } from "@/components/ui/icon";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { date, n } from "@/lib/format";
import { useWorkspace, type ExportRec } from "@/stores/workspace";

export function ExportsView() {
  const toast = useToast();
  const exports = useWorkspace((s) => s.exports);

  const cols: Col<ExportRec>[] = [
    {
      key: "name",
      label: "Name",
      render: (x) => (
        <div className="person">
          <Icon name="file" />
          <b>{x.name}</b>
        </div>
      ),
    },
    {
      key: "rows",
      label: "Rows",
      cls: "c-num",
      render: (x) => <span className="num">{n(x.rows)}</span>,
    },
    { key: "fmt", label: "Format", render: (x) => <span className="badge">{x.fmt}</span> },
    {
      key: "ts",
      label: "Date",
      cls: "hide-sm",
      render: (x) => <span suppressHydrationWarning>{date(x.ts)}</span>,
    },
    {
      key: "dl",
      label: "",
      sortable: false,
      cls: "c-num",
      render: () => (
        <button
          className="btn btn--ghost btn--sm"
          type="button"
          onClick={() => toast("In the real app this re-downloads the file from storage.")}
        >
          <Icon name="download" size="sm" />
          Download
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Exports" desc="Every file you've exported. Re-downloading is free." />
      <section className="card">
        <DataTable
          rows={exports}
          cols={cols}
          initialSort="ts"
          initialDir={-1}
          empty={
            <EmptyState
              icon="download"
              title="No exports yet"
              desc="Export a list or search selection and it appears here."
            />
          }
        />
      </section>
    </>
  );
}

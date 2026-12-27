"use client";

import { Icon } from "@/components/ui/icon";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { date, n } from "@/lib/format";
import { useWorkspace, type ExportRec } from "@/stores/workspace";

export function ExportsView() {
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
  ];

  return (
    <>
      <PageHeader
        title="Exports"
        desc="Your export history — file name, row count and format for every CSV you've generated."
      />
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

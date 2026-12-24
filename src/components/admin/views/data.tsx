"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Kpi, Kpis } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Delta, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n } from "@/lib/format";
import { data } from "@/lib/sample-data";
import type { DataSource } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

const COVERAGE: [string, number][] = [
  ["Pakistan", 642000],
  ["United Arab Emirates", 214000],
  ["Saudi Arabia", 131000],
  ["United Kingdom", 98000],
  ["United States", 87000],
  ["Qatar", 41000],
];
const MAX = COVERAGE[0][1];

export function DataView() {
  const toast = useToast();
  const record = useAdmin((s) => s.record);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const cols: Col<DataSource & { id: string }>[] = [
    { key: "name", label: "Source", render: (s) => <b>{s.name}</b> },
    {
      key: "records",
      label: "Records",
      cls: "c-num",
      render: (s) => (s.records ? n(s.records) : "–"),
    },
    { key: "fresh", label: "Avg age", cls: "c-num hide-sm", render: (s) => s.fresh + "d" },
    { key: "accuracy", label: "Accuracy", cls: "c-num", render: (s) => s.accuracy + "%" },
    { key: "status", label: "Status", render: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Data quality"
        desc={
          <>
            Sources, freshness, accuracy and coverage.{" "}
            <span className="badge badge--warn" title="Sample data for the prototype">
              Sample data
            </span>
          </>
        }
        actions={
          <button className="btn btn--secondary" type="button" onClick={() => setVerifyOpen(true)}>
            <Icon name="refresh" />
            Re-verify stale records
          </button>
        }
      />

      <Kpis>
        <Kpi
          label="Records"
          value="1.24M"
          foot={
            <>
              <Delta value={3.2} /> this month
            </>
          }
          icon="db"
        />
        <Kpi label="Verified ≤ 90 days" value="87.4%" foot={<Delta value={1.1} />} icon="shield" />
        <Kpi
          label="Bounce rate (reported)"
          value="3.2%"
          foot={
            <>
              <Delta value={-0.4} goodUp={false} /> lower is better
            </>
          }
          icon="mail"
        />
        <Kpi label="Opt-outs suppressed" value="1,906" foot="all time" icon="lock" />
      </Kpis>

      <div className="grid-main">
        <section className="card">
          <div className="card__hd">
            <h2>Sources</h2>
          </div>
          <DataTable rows={data.sources.map((s, i) => ({ ...s, id: "s" + i }))} cols={cols} />
        </section>
        <section className="card">
          <div className="card__hd">
            <h2>Coverage by country</h2>
          </div>
          <div className="card__bd bars">
            {COVERAGE.map(([country, count]) => (
              <div className="bars__row" key={country}>
                <span>{country}</span>
                <div className="progress">
                  <i style={{ width: (count / MAX) * 100 + "%" }} />
                </div>
                <span className="mono">{Math.round(count / 1e3)}k</span>
              </div>
            ))}
            <p className="hint">Gap to fill next: Saudi Arabia, procurement roles.</p>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        title="Re-verify 64,000 stale records?"
        desc="Runs in the background over about 6 hours and uses verification-service quota."
        ok="Start job"
        onOk={() => {
          record("started re-verification of stale records", "refresh");
          setVerifyOpen(false);
          toast("Re-verification job queued");
        }}
      />
    </>
  );
}

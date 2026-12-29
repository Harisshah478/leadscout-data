"use client";

import { useEffect } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Kpi, Kpis } from "@/components/ui/card";
import { Callout } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n } from "@/lib/format";
import type { DataSource } from "@/lib/types";
import { useAdmin } from "@/stores/admin";

export function DataView() {
  const sources = useAdmin((s) => s.sources);
  const stats = useAdmin((s) => s.stats);

  useEffect(() => {
    void useAdmin.getState().loadStats();
  }, []);

  const people = stats?.people ?? 0;
  const verified = stats?.verified90 ?? 0;
  const unlocks = stats?.unlocks ?? 0;
  const bounced = stats?.bounced ?? 0;
  const verifiedPct = people ? ((verified / people) * 100).toFixed(1) : "0.0";
  const bouncePct = unlocks ? ((bounced / unlocks) * 100).toFixed(1) : "0.0";
  const coverage = (stats?.coverage ?? []).filter((c) => c.count > 0);
  const maxCoverage = Math.max(1, ...coverage.map((c) => c.count));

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
        desc="Sources, freshness, accuracy and coverage from your live workspace data."
      />

      <Callout tone="info" icon="help">
        Automated re-verification is not connected yet. Freshness and accuracy below reflect the
        stored source metrics and account data.
      </Callout>

      <Kpis>
        <Kpi
          label="Contacts"
          value={stats ? n(people) : "…"}
          foot={stats ? `${n(stats.companies)} companies` : "Loading live counts…"}
          icon="db"
        />
        <Kpi
          label="Verified ≤ 90 days"
          value={stats ? `${verifiedPct}%` : "…"}
          foot={stats ? `${n(verified)} of ${n(people)} contacts` : "Loading live counts…"}
          icon="shield"
        />
        <Kpi
          label="Bounce rate (reported)"
          value={stats ? `${bouncePct}%` : "…"}
          foot={stats ? `${n(bounced)} of ${n(unlocks)} unlocks` : "Loading live counts…"}
          icon="mail"
        />
        <Kpi
          label="Opt-outs suppressed"
          value={stats ? n(stats.suppressions) : "…"}
          foot="all time"
          icon="lock"
        />
      </Kpis>

      <div className="grid-main">
        <section className="card">
          <div className="card__hd">
            <h2>Sources</h2>
          </div>
          <DataTable
            rows={sources.map((s, i) => ({ ...s, id: s.name + "-" + i }))}
            cols={cols}
          />
        </section>
        <section className="card">
          <div className="card__hd">
            <h2>Coverage by country</h2>
          </div>
          <div className="card__bd bars">
            {coverage.length ? (
              coverage.map(({ country, count }) => (
                <div className="bars__row" key={country}>
                  <span>{country}</span>
                  <div className="progress">
                    <i style={{ width: (count / maxCoverage) * 100 + "%" }} />
                  </div>
                  <span className="mono">{n(count)}</span>
                </div>
              ))
            ) : (
              <p className="muted">
                {stats ? "No company coverage data yet." : "Loading coverage data…"}
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

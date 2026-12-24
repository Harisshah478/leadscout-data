"use client";

import { useState } from "react";
import { OrdersTable } from "@/components/admin/orders-table";
import { useToast } from "@/components/overlays/toast";
import { Badge } from "@/components/ui/badge";
import { Kpi, Kpis } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { rs } from "@/lib/format";
import { data } from "@/lib/sample-data";
import { useAdmin } from "@/stores/admin";

const TABS = ["All", "Paid", "Pending", "Failed", "Refunded"] as const;

export function OrdersView() {
  const toast = useToast();
  useAdmin((s) => s.tick);
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");

  const collected = data.orders
    .filter((o) => o.status === "Paid")
    .reduce((a, o) => a + o.amount, 0);
  const failed = data.orders.filter((o) => o.status === "Failed").length;
  const pending = data.orders.filter((o) => o.status === "Pending").length;
  const refunded = data.orders.filter((o) => o.status === "Refunded").length;
  const rows = tab === "All" ? data.orders : data.orders.filter((o) => o.status === tab);

  return (
    <>
      <PageHeader
        title="Payments"
        desc={
          <>
            Subscriptions, credit packs and done-for-you orders.{" "}
            <Badge tone="warn">Sample data</Badge>
          </>
        }
      />

      <Kpis>
        <Kpi label="Collected" value={rs(collected)} foot="last 40 payments" icon="coins" />
        <Kpi
          label="Failed"
          value={failed}
          foot={
            <button
              className="link-btn"
              type="button"
              onClick={() => toast("Retrying failed charges with the provider…")}
            >
              Retry all
            </button>
          }
          icon="x"
        />
        <Kpi label="Pending" value={pending} foot="bank transfers to reconcile" icon="clock" />
        <Kpi label="Refunded" value={refunded} icon="refresh" />
      </Kpis>

      <section className="card">
        <div className="tabs" role="tablist" style={{ padding: "0 14px" }}>
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <OrdersTable rows={rows} />
      </section>
    </>
  );
}

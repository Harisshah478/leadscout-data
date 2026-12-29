"use client";

import { useState } from "react";
import { OrdersTable } from "@/components/admin/orders-table";
import { Kpi, Kpis } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { rs } from "@/lib/format";
import { useAdmin } from "@/stores/admin";

const TABS = ["All", "Paid", "Pending", "Failed", "Refunded"] as const;

export function OrdersView() {
  const orders = useAdmin((s) => s.orders);
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");

  const collected = orders
    .filter((o) => o.status === "Paid")
    .reduce((a, o) => a + (o.amount || 0), 0);
  const failed = orders.filter((o) => o.status === "Failed").length;
  const pending = orders.filter((o) => o.status === "Pending").length;
  const refunded = orders.filter((o) => o.status === "Refunded").length;
  const rows = tab === "All" ? orders : orders.filter((o) => o.status === tab);

  return (
    <>
      <PageHeader
        title="Payments"
        desc="Subscriptions, credit packs and done-for-you orders recorded in your workspace."
      />

      <Kpis>
        <Kpi label="Collected" value={rs(collected)} foot="paid orders" icon="coins" />
        <Kpi label="Failed" value={failed} foot="failed orders" icon="x" />
        <Kpi label="Pending" value={pending} foot="awaiting reconciliation" icon="clock" />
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

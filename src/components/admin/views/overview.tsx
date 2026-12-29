"use client";

import Link from "next/link";
import { OrdersTable } from "@/components/admin/orders-table";
import { useToast } from "@/components/overlays/toast";
import { Kpi, Kpis } from "@/components/ui/card";
import { LineChart } from "@/components/ui/chart";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { quote, downloadCsv } from "@/lib/csv";
import { n, rs } from "@/lib/format";
import { useAdmin } from "@/stores/admin";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function OverviewView() {
  const toast = useToast();
  const orgs = useAdmin((s) => s.orgs);
  const orders = useAdmin((s) => s.orders);
  const users = useAdmin((s) => s.users);
  const tickets = useAdmin((s) => s.tickets);
  const requests = useAdmin((s) => s.requests);
  const privacy = useAdmin((s) => s.privacy);
  const sources = useAdmin((s) => s.sources);
  const plans = useAdmin((s) => s.plans);

  const paid = orgs.filter((o) => o.mrr > 0 && o.status !== "Suspended");
  const mrr = paid.reduce((a, o) => a + (o.mrr || 0), 0);
  const used30 = orgs.reduce((a, o) => a + (o.used30 || 0), 0);
  const pastDue = orgs.filter((o) => o.status === "Past due").length;

  const paidOrders = orders.filter((o) => o.status === "Paid");
  const latestPaidTs = paidOrders.reduce((a, o) => Math.max(a, o.ts), 0);
  const anchor = latestPaidTs ? new Date(latestPaidTs) : null;
  const months = anchor
    ? Array.from({ length: 12 }, (_, i) => {
        const d = new Date(
          Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - 11 + i, 1),
        );
        return {
          key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`,
          label: MONTHS[d.getUTCMonth()],
          start: d.getTime(),
          end: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).getTime(),
        };
      })
    : [];
  const subscriptions = months.map((m) =>
    paidOrders
      .filter((o) => o.kind.toLowerCase().includes("subscription") && o.ts >= m.start && o.ts < m.end)
      .reduce((a, o) => a + o.amount, 0),
  );
  const packs = months.map((m) =>
    paidOrders
      .filter((o) => !o.kind.toLowerCase().includes("subscription") && o.ts >= m.start && o.ts < m.end)
      .reduce((a, o) => a + o.amount, 0),
  );

  const mix = new Map<string, number>();
  for (const o of orgs) mix.set(o.plan, (mix.get(o.plan) ?? 0) + 1);
  const planNames = plans.map((p) => p.name);
  for (const name of mix.keys()) if (!planNames.includes(name)) planNames.push(name);

  const pay = new Map<string, number>();
  for (const o of paidOrders) pay.set(o.method, (pay.get(o.method) ?? 0) + o.amount);
  const payTot = [...pay.values()].reduce((a, b) => a + b, 0);

  const funnel: [string, number][] = [
    ["Signed up", users.length],
    ["Workspaces", orgs.length],
    ["Paid workspaces", paid.length],
  ];
  const funnelMax = Math.max(1, ...funnel.map(([, v]) => v));

  const urgent = tickets.find((t) => t.status === "Open" && (t.pri === "Urgent" || t.pri === "High"));
  const unhealthy = sources.find((s) => s.status !== "Healthy");
  const openRequest = requests.find((r) => r.status !== "Delivered");
  const newPrivacy = privacy.filter((r) => r.status === "New").length;
  const attention: { tone: "bad" | "warn" | "brand"; label: string; text: string; href: string }[] = [];
  if (urgent) {
    attention.push({
      tone: "bad",
      label: urgent.pri,
      text: `${urgent.id} · ${urgent.subject}`,
      href: "/admin/support",
    });
  }
  if (unhealthy) {
    attention.push({
      tone: unhealthy.status === "Degraded" ? "bad" : "warn",
      label: unhealthy.status,
      text: `${unhealthy.name} source is ${unhealthy.status.toLowerCase()}`,
      href: "/admin/data",
    });
  }
  if (pastDue > 0) {
    attention.push({
      tone: "warn",
      label: String(pastDue),
      text: `${pastDue} workspace${pastDue === 1 ? "" : "s"} past due`,
      href: "/admin/customers?status=Past%20due",
    });
  }
  if (openRequest) {
    attention.push({
      tone: "warn",
      label: openRequest.due < 0 ? "Overdue" : openRequest.due === 0 ? "Due" : `${openRequest.due}d`,
      text: `${openRequest.id} · ${openRequest.status}`,
      href: "/admin/requests",
    });
  }
  if (newPrivacy > 0) {
    attention.push({
      tone: "brand",
      label: "New",
      text: `${newPrivacy} new privacy request${newPrivacy === 1 ? "" : "s"}`,
      href: "/admin/privacy",
    });
  }

  function exportOverview() {
    const lines = [
      ["Metric", "Value"].map(quote).join(","),
      ["MRR (PKR)", quote(mrr)].join(","),
      ["Paying workspaces", quote(paid.length)].join(","),
      ["Total workspaces", quote(orgs.length)].join(","),
      ["Credits consumed (30 days)", quote(used30)].join(","),
      ["Registered users", quote(users.length)].join(","),
      ["Paid share", quote(orgs.length ? Math.round((paid.length / orgs.length) * 100) + "%" : "0%")].join(","),
    ];
    downloadCsv("leadscout-overview.csv", "\ufeff" + lines.join("\r\n"));
    toast("Overview CSV downloaded");
  }

  return (
    <>
      <PageHeader
        title="Overview"
        desc="Live platform health from your Supabase workspace."
        actions={
          <button className="btn btn--secondary" type="button" onClick={exportOverview}>
            <Icon name="download" />
            Export CSV
          </button>
        }
      />

      <Kpis>
        <Kpi label="MRR" value={rs(mrr)} foot="active paid workspaces" icon="chart" />
        <Kpi
          label="Paying workspaces"
          value={paid.length}
          foot={`${orgs.length} total workspaces`}
          icon="building"
        />
        <Kpi label="Credits consumed" value={n(used30)} foot="last 30 days" icon="coins" />
        <Kpi
          label="Paid share"
          value={orgs.length ? `${Math.round((paid.length / orgs.length) * 100)}%` : "–"}
          foot={`${paid.length} of ${orgs.length} workspaces`}
          icon="arrowUp"
        />
      </Kpis>

      <div className="grid-main">
        <section className="card">
          <div className="card__hd">
            <h2 className="grow">Collected revenue</h2>
            <div className="legend">
              <span>
                <i className="dot" style={{ background: "var(--brand)" }} />
                Subscriptions
              </span>
              <span>
                <i className="dot" style={{ background: "var(--credit)" }} />
                Packs &amp; lists
              </span>
            </div>
          </div>
          <div className="card__bd">
            {payTot > 0 ? (
              <LineChart
                series={[
                  { data: subscriptions, color: "var(--brand)", fill: true },
                  { data: packs, color: "var(--credit)" },
                ]}
                labels={months.map((m) => m.label)}
                fmt={(v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.round(v / 1e3) + "k")}
                label="Collected revenue in rupees, last 12 months"
              />
            ) : (
              <p className="muted" style={{ padding: "12px 0" }}>
                No paid orders have been recorded yet. Revenue will appear here once payments are
                reconciled.
              </p>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2 className="grow">Needs attention</h2>
          </div>
          <ul className="list">
            {attention.length ? (
              attention.map((item) => (
                <li key={item.text}>
                  <span
                    className={`badge ${
                      item.tone === "bad"
                        ? "badge--bad"
                        : item.tone === "warn"
                          ? "badge--warn"
                          : "badge--brand"
                    }`}
                  >
                    {item.label}
                  </span>
                  <Link className="grow" href={item.href}>
                    {item.text}
                  </Link>
                </li>
              ))
            ) : (
              <li className="muted">Nothing needs attention right now.</li>
            )}
          </ul>
        </section>
      </div>

      <div className="grid-3">
        <section className="card">
          <div className="card__hd">
            <h2>Account funnel</h2>
          </div>
          <div className="card__bd funnel">
            {funnel.map(([label, v], i) => (
              <div className="funnel__step" key={label}>
                <span>{label}</span>
                <div
                  className="funnel__bar"
                  style={{
                    width: Math.max(4, (v / funnelMax) * 100) + "%",
                    opacity: 1 - i * 0.15,
                  }}
                />
                <span className="mono">{n(v)}</span>
              </div>
            ))}
            <p className="hint">
              Visitor and search analytics are not tracked yet, so this shows account milestones
              only.
            </p>
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2>Plan mix</h2>
          </div>
          <div className="card__bd bars">
            {planNames.length ? (
              planNames.map((p) => {
                const c = mix.get(p) ?? 0;
                return (
                  <div className="bars__row" key={p}>
                    <span>{p}</span>
                    <div className="progress">
                      <i style={{ width: orgs.length ? (c / orgs.length) * 100 + "%" : "0%" }} />
                    </div>
                    <span className="mono">{c}</span>
                  </div>
                );
              })
            ) : (
              <p className="muted">No workspaces yet.</p>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2>Payment methods</h2>
          </div>
          <div className="card__bd bars">
            {payTot > 0 ? (
              [...pay.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([k, value]) => (
                  <div className="bars__row" key={k}>
                    <span>{k}</span>
                    <div className="progress progress--ok">
                      <i style={{ width: (value / payTot) * 100 + "%" }} />
                    </div>
                    <span className="mono">{Math.round((value / payTot) * 100)}%</span>
                  </div>
                ))
            ) : (
              <p className="muted">No paid orders recorded yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card__hd">
          <h2 className="grow">Latest payments</h2>
          <Link className="btn btn--ghost btn--sm" href="/admin/orders">
            All payments
          </Link>
        </div>
        <OrdersTable rows={orders.slice(0, 6)} compact />
      </section>
    </>
  );
}

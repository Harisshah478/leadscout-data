"use client";

import Link from "next/link";
import { OrdersTable } from "@/components/admin/orders-table";
import { useToast } from "@/components/overlays/toast";
import { Badge } from "@/components/ui/badge";
import { Kpi, Kpis } from "@/components/ui/card";
import { LineChart } from "@/components/ui/chart";
import { Icon } from "@/components/ui/icon";
import { Delta, PageHeader } from "@/components/ui/page";
import { Select } from "@/components/ui/form";
import { n, rs } from "@/lib/format";
import { data } from "@/lib/sample-data";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FUNNEL: [string, number][] = [
  ["Visitors", 18400],
  ["Signed up", 1210],
  ["Ran a search", 930],
  ["Unlocked a contact", 702],
  ["Paid", 177],
];

export function OverviewView() {
  const toast = useToast();
  const paid = data.orgs.filter((o) => o.mrr > 0 && o.status !== "Suspended");
  const mrr = paid.reduce((a, o) => a + o.mrr, 0);
  const rev = MONTHS.map((_, i) => Math.round(mrr * (0.25 + i * 0.07)));
  const packs = MONTHS.map((_, i) => Math.round(mrr * (0.08 + Math.abs(Math.sin(i)) * 0.12)));
  const used30 = data.orgs.reduce((a, o) => a + o.used30, 0);

  const mix: Record<string, number> = {};
  data.orgs.forEach((o) => {
    mix[o.plan] = (mix[o.plan] || 0) + 1;
  });
  const pay: Record<string, number> = {};
  data.orders.forEach((o) => {
    pay[o.method] = (pay[o.method] || 0) + o.amount;
  });
  const payTot = Object.values(pay).reduce((a, b) => a + b, 0);
  const pastDue = data.orgs.filter((o) => o.status === "Past due").length;

  return (
    <>
      <PageHeader
        title="Overview"
        desc={
          <>
            Platform health at a glance. <Badge tone="warn">Sample data</Badge>
          </>
        }
        actions={
          <>
            <Select style={{ width: "auto" }} aria-label="Period" defaultValue="Last 30 days">
              <option>Last 30 days</option>
              <option>Last 90 days</option>
              <option>This year</option>
            </Select>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => toast("Report export queued. You'll get an email with the CSV.")}
            >
              <Icon name="download" />
              Export
            </button>
          </>
        }
      />

      <Kpis>
        <Kpi
          label="MRR"
          value={rs(mrr)}
          foot={
            <>
              <Delta value={12.4} /> vs last month
            </>
          }
          icon="chart"
        />
        <Kpi
          label="Paying workspaces"
          value={paid.length}
          foot={
            <>
              <Delta value={8.1} /> · {data.orgs.length} total
            </>
          }
          icon="building"
        />
        <Kpi
          label="Credits consumed"
          value={n(used30)}
          foot={
            <>
              <Delta value={17.9} /> · 30 days
            </>
          }
          icon="coins"
        />
        <Kpi
          label="Free → paid"
          value="14.6%"
          foot={
            <>
              <Delta value={-1.2} /> · trial cohort
            </>
          }
          icon="arrowUp"
        />
      </Kpis>

      <div className="grid-main">
        <section className="card">
          <div className="card__hd">
            <h2 className="grow">Revenue</h2>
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
            <LineChart
              series={[
                { data: rev, color: "var(--brand)", fill: true },
                { data: packs, color: "var(--credit)" },
              ]}
              labels={MONTHS}
              fmt={(v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.round(v / 1e3) + "k")}
              label="Monthly revenue in rupees"
            />
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2 className="grow">Needs attention</h2>
          </div>
          <ul className="list">
            <li>
              <Badge tone="bad">Urgent</Badge>
              <Link className="grow" href="/admin/support">
                JazzCash payment taken, credits not added
              </Link>
            </li>
            <li>
              <Badge tone="bad">Degraded</Badge>
              <Link className="grow" href="/admin/data">
                Email verification service slow
              </Link>
            </li>
            <li>
              <Badge tone="warn">{pastDue}</Badge>
              <Link className="grow" href="/admin/customers">
                Workspaces past due
              </Link>
            </li>
            <li>
              <Badge tone="warn">Due</Badge>
              <Link className="grow" href="/admin/requests">
                REQ-1179 due today, in QA
              </Link>
            </li>
            <li>
              <Badge tone="brand">New</Badge>
              <Link className="grow" href="/admin/privacy">
                1 new opt-out request
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <div className="grid-3">
        <section className="card">
          <div className="card__hd">
            <h2>Signup funnel</h2>
          </div>
          <div className="card__bd funnel">
            {FUNNEL.map(([label, v], i) => (
              <div className="funnel__step" key={label}>
                <span>{label}</span>
                <div
                  className="funnel__bar"
                  style={{
                    width: Math.max(4, (v / FUNNEL[0][1]) * 100) + "%",
                    opacity: 1 - i * 0.15,
                  }}
                />
                <span className="mono">{n(v)}</span>
              </div>
            ))}
            <p className="hint">Biggest drop: visitor → sign up (6.6%). Test the hero offer.</p>
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2>Plan mix</h2>
          </div>
          <div className="card__bd bars">
            {["Free", "Pay as you go", "Starter", "Growth", "Business"].map((p) => {
              const c = mix[p] || 0;
              return (
                <div className="bars__row" key={p}>
                  <span>{p}</span>
                  <div className="progress">
                    <i style={{ width: (c / data.orgs.length) * 100 + "%" }} />
                  </div>
                  <span className="mono">{c}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="card__hd">
            <h2>Payment methods</h2>
          </div>
          <div className="card__bd bars">
            {Object.keys(pay)
              .sort((a, b) => pay[b] - pay[a])
              .map((k) => (
                <div className="bars__row" key={k}>
                  <span>{k}</span>
                  <div className="progress progress--ok">
                    <i style={{ width: (pay[k] / payTot) * 100 + "%" }} />
                  </div>
                  <span className="mono">{Math.round((pay[k] / payTot) * 100)}%</span>
                </div>
              ))}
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
        <OrdersTable rows={data.orders.slice(0, 6)} compact />
      </section>
    </>
  );
}

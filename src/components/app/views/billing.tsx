"use client";

import { useState } from "react";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Input, Progress } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Kpi, Kpis } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { date, n, rs } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { ANNUAL_OFF, getPlan, packs, plans, type Pack, type Plan } from "@/lib/plans";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";

const METHODS = [
  ["JazzCash", "Mobile wallet · instant"],
  ["Easypaisa", "Mobile wallet · instant"],
  ["Card", "Visa / Mastercard via secure provider page"],
  ["Bank transfer", "IBFT · applied same business day"],
];

const DAYS = Array.from({ length: 30 }, (_, j) => {
  const i = 29 - j;
  return Math.round(30 + 50 * Math.abs(Math.sin(i / 3)) + (i % 7 === 0 ? 0 : 20));
});

function Chart({ labels }: { labels: string[] }) {
  const W = 640;
  const H = 220;
  const pl = 40;
  const pr = 10;
  const pt = 12;
  const pb = 26;
  const max = Math.max(...DAYS) * 1.1;
  const count = DAYS.length;
  const x = (i: number) => pl + (i * (W - pl - pr)) / (count - 1);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / max);
  const d = DAYS.map((v, j) => `${j ? "L" : "M"}${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const grid = Array.from({ length: 5 }, (_, i) => {
    const v = (max * i) / 4;
    return (
      <g key={i}>
        <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} />
        <text x={pl - 6} y={y(v) + 4} textAnchor="end">
          {n(v)}
        </text>
      </g>
    );
  });
  const step = Math.ceil(count / 7);
  const xlabels = labels.map((l, j) =>
    j % step === 0 || j === count - 1 ? (
      <text
        key={j}
        x={x(j)}
        y={H - 6}
        textAnchor={j === count - 1 ? "end" : j === 0 ? "start" : "middle"}
      >
        {l}
      </text>
    ) : null,
  );
  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Daily credits used"
    >
      <g className="grid">{grid}</g>
      {xlabels}
      <path
        d={`${d} L${x(count - 1)} ${y(0)} L${x(0)} ${y(0)}Z`}
        fill="var(--brand)"
        opacity=".1"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--brand)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface Invoice {
  id: string;
  date: number;
  amt: number;
  st: string;
  m: string;
}

export function BillingView() {
  const toast = useToast();
  const user = useSession((s) => s.user);
  const credits = useWorkspace((s) => s.credits);
  const billing = useWorkspace((s) => s.billing);
  const annual = billing.annual;

  const planId = user?.plan || "free";
  const plan = getPlan(planId) ?? plans[0];
  const used = planId === "free" ? 100 - Math.min(100, credits) : 1840;
  const allow = planId === "free" ? 100 : (plan.credits ?? 0);

  const [checkout, setCheckout] = useState<"pack" | "plan" | "method" | null>(null);
  const [targetPlan, setTargetPlan] = useState<Plan | null>(null);
  const [selPack, setSelPack] = useState(1);
  const [method, setMethod] = useState(billing.method);
  const [coupon, setCoupon] = useState("");
  const [disc, setDisc] = useState(0);
  const [success, setSuccess] = useState<{ title: string; body: string } | null>(null);
  const [taxOpen, setTaxOpen] = useState(false);
  const [ntn, setNtn] = useState("");
  const [address, setAddress] = useState("");

  const now = useClientNow();
  const labels = Array.from({ length: 30 }, (_, j) => {
    const d = new Date(now - (29 - j) * 864e5);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });

  const invRows: Invoice[] = [0, 1, 2, 3].map((i) => ({
    id: `INV-2431${8 - i}`,
    date: now - i * 30 * 864e5,
    amt: plan.monthly || 2500,
    st: "Paid",
    m: billing.method,
  }));
  const invCols: Col<Invoice>[] = [
    { key: "id", label: "Invoice", render: (x) => <span className="mono">{x.id}</span> },
    {
      key: "date",
      label: "Date",
      render: (x) => <span suppressHydrationWarning>{date(x.date)}</span>,
    },
    { key: "amt", label: "Amount", cls: "c-num", render: (x) => rs(x.amt) },
    { key: "m", label: "Method", cls: "hide-sm", render: (x) => x.m },
    { key: "st", label: "Status", render: (x) => <StatusBadge status={x.st} /> },
    {
      key: "pdf",
      label: "",
      sortable: false,
      cls: "c-num",
      render: () => (
        <button
          className="btn btn--ghost btn--sm"
          type="button"
          onClick={() => toast("In the real app this downloads the invoice PDF.")}
        >
          PDF
        </button>
      ),
    },
  ];

  function openCheckout(kind: "pack" | "plan" | "method", p: Plan | null = null) {
    setCheckout(kind);
    setTargetPlan(p);
    setSelPack(1);
    setMethod(billing.method);
    setCoupon("");
    setDisc(0);
  }

  const pack: Pack = packs[selPack] ?? packs[1];
  const price =
    checkout === "plan" && targetPlan
      ? annual
        ? (targetPlan.monthly ?? 0) * (1 - ANNUAL_OFF) * 12
        : (targetPlan.monthly ?? 0)
      : pack.rs;
  const discount = Math.round(price * disc);

  function confirmCheckout() {
    if (!checkout) return;
    const st = useWorkspace.getState();
    useWorkspace.setState((s) => ({ billing: { ...s.billing, method } }));
    if (checkout === "pack") {
      st.addCredits(pack.credits);
      st.log(`Bought ${n(pack.credits)} credits with ${method}`, "coins");
      setSuccess({
        title: "Payment successful (demo)",
        body: `${n(pack.credits)} credits added. New balance: ${n(useWorkspace.getState().credits)}.`,
      });
    } else if (checkout === "plan" && targetPlan) {
      useSession.setState((s) => (s.user ? { user: { ...s.user, plan: targetPlan.id } } : s));
      st.addCredits(targetPlan.credits ?? 0);
      st.log(`Switched to ${targetPlan.name}`, "card");
      setSuccess({
        title: "Payment successful (demo)",
        body: `You're on ${targetPlan.name}. Your invoice is in Billing.`,
      });
    } else {
      setSuccess({
        title: "Payment method saved",
        body: `We'll use ${method} for future payments.`,
      });
    }
    setCheckout(null);
  }

  return (
    <>
      <PageHeader
        title="Billing & credits"
        desc="Your plan, balance, payment methods and invoices."
        actions={
          <button className="btn btn--primary" type="button" onClick={() => openCheckout("pack")}>
            <Icon name="plus" />
            Buy credits
          </button>
        }
      />

      <Kpis>
        <Kpi
          label="Current plan"
          value={plan.name}
          foot={plan.monthly ? `${rs(plan.monthly)} / month` : "No subscription"}
          icon="card"
        />
        <Kpi
          label="Credits left"
          value={n(credits)}
          foot={
            credits < 50 ? (
              <span className="badge badge--warn">Running low</span>
            ) : (
              "renews on 1 Jan"
            )
          }
          icon="coins"
        />
        <Kpi
          label="Used this cycle"
          value={n(used)}
          foot={
            <Progress
              className="grow"
              value={allow ? Math.min(100, Math.round((used / allow) * 100)) : 0}
            />
          }
          icon="chart"
        />
        <Kpi
          label="Payment method"
          value={billing.method}
          foot={
            <button className="link-btn" type="button" onClick={() => openCheckout("method")}>
              Change
            </button>
          }
          icon="lock"
        />
      </Kpis>

      <section className="card">
        <div className="card__hd">
          <h2 className="grow">Credit usage, last 30 days</h2>
          <div className="legend">
            <span>
              <i className="dot" style={{ background: "var(--brand)" }} />
              Credits used
            </span>
          </div>
        </div>
        <div className="card__bd">
          <Chart labels={labels} />
        </div>
      </section>

      <section className="stack">
        <div className="row row--between row--wrap">
          <h2 style={{ fontSize: 18 }}>Plans</h2>
          <div className="seg" role="group" aria-label="Billing period">
            <button
              type="button"
              aria-pressed={!annual}
              onClick={() =>
                useWorkspace.setState((s) => ({ billing: { ...s.billing, annual: false } }))
              }
            >
              Monthly
            </button>
            <button
              type="button"
              aria-pressed={annual}
              onClick={() =>
                useWorkspace.setState((s) => ({ billing: { ...s.billing, annual: true } }))
              }
            >
              Yearly · save 20%
            </button>
          </div>
        </div>
        <div className="plans">
          {plans
            .filter((p) => p.id !== "payg")
            .map((p) => {
              const cur = p.id === planId;
              const m = p.monthly ? (annual ? p.monthly * (1 - ANNUAL_OFF) : p.monthly) : 0;
              return (
                <div
                  key={p.id}
                  className={["card", "plan", p.popular && "is-pop", cur && "is-current"]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {p.popular && <span className="plan__tag badge badge--brand">Most popular</span>}
                  <h3>{p.name}</h3>
                  {annual && p.monthly && <span className="was">{rs(p.monthly)}</span>}
                  <div className="price">
                    {rs(m)}
                    <small> / mo</small>
                  </div>
                  <ul>
                    {p.feats.slice(0, 4).map((f) => (
                      <li key={f}>
                        <Icon name="check" size="sm" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    className={`btn ${cur ? "btn--secondary" : p.popular ? "btn--primary" : "btn--secondary"} btn--block`}
                    type="button"
                    disabled={cur}
                    onClick={() => openCheckout("plan", p)}
                  >
                    {cur
                      ? "Current plan"
                      : plans.indexOf(p) > plans.indexOf(plan)
                        ? "Upgrade"
                        : "Switch"}
                  </button>
                </div>
              );
            })}
        </div>
      </section>

      <section className="card">
        <div className="card__hd">
          <h2 className="grow">Invoices</h2>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => setTaxOpen(true)}>
            <Icon name="edit" size="sm" />
            Tax details (NTN)
          </button>
        </div>
        <DataTable rows={invRows} cols={invCols} compact />
      </section>

      <Modal
        open={!!checkout}
        onOpenChange={(o) => {
          if (!o) setCheckout(null);
        }}
        title={
          checkout === "plan" && targetPlan
            ? `Switch to ${targetPlan.name}`
            : checkout === "pack"
              ? "Buy credits"
              : "Payment method"
        }
        ok={checkout === "method" ? "Save method" : "Continue to payment"}
        onOk={confirmCheckout}
      >
        <div className="stack">
          {checkout === "pack" && (
            <div className="field">
              <span className="label">Choose a pack</span>
              <div className="choice">
                {packs.map((k, i) => (
                  <label key={k.rs}>
                    <input
                      type="radio"
                      name="pk"
                      checked={selPack === i}
                      onChange={() => setSelPack(i)}
                    />
                    <span className="grow">
                      <b className="mono">{n(k.credits)}</b> credits
                      <br />
                      <span className="muted">
                        {rs(k.rs)}
                        {k.bonus ? ` · ${k.bonus}` : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {checkout === "plan" && targetPlan && (
            <div className="callout callout--info">
              <Icon name="sparkle" />
              <span>
                <b>{n(targetPlan.credits ?? 0)} credits</b> every month, {targetPlan.seats} seat
                {targetPlan.seats > 1 ? "s" : ""}. Upgrades apply now, pro-rated; you can cancel any
                time.
              </span>
            </div>
          )}
          <div className="field" style={{ marginTop: 14 }}>
            <span className="label">Pay with</span>
            <div className="stack" style={{ gap: 8 }}>
              {METHODS.map(([m, desc]) => (
                <label
                  className="check"
                  style={{
                    padding: 12,
                    border: "1px solid var(--line-strong)",
                    borderRadius: "var(--r)",
                  }}
                  key={m}
                >
                  <input
                    type="radio"
                    name="pm"
                    checked={method === m}
                    onChange={() => setMethod(m)}
                  />{" "}
                  <span className="grow">
                    <b>{m}</b>
                    <br />
                    <span className="muted" style={{ fontSize: 12.5 }}>
                      {desc}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
          {checkout !== "method" && (
            <>
              <div className="row" style={{ marginTop: 14 }}>
                <Input
                  className="input--sm grow"
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                />
                <button
                  className="btn btn--secondary btn--sm"
                  type="button"
                  onClick={() => {
                    if (coupon.trim().toUpperCase() === "LAUNCH25") {
                      setDisc(0.25);
                      toast("LAUNCH25 applied: 25% off");
                    } else {
                      setDisc(0);
                      toast("That code isn't valid", { bad: true });
                    }
                  }}
                >
                  Apply
                </button>
              </div>
              <div className="calc__out" style={{ marginTop: 14 }}>
                <div className="row row--between">
                  <span>
                    {checkout === "plan" && targetPlan
                      ? `${targetPlan.name} · ${annual ? "yearly" : "monthly"}`
                      : `${n(pack.credits)} credits`}
                  </span>
                  <b>{rs(price)}</b>
                </div>
                {discount > 0 && (
                  <div className="row row--between">
                    <span>Coupon</span>
                    <b style={{ color: "var(--ok)" }}>−{rs(discount)}</b>
                  </div>
                )}
                <div className="row row--between">
                  <span>Total due today</span>
                  <b>{rs(price - discount)}</b>
                </div>
              </div>
            </>
          )}
          <p className="hint" style={{ marginTop: 12 }}>
            <Icon name="lock" size="sm" /> You&apos;ll confirm on the provider&apos;s secure page.
            LeadScout never sees your card or wallet PIN.
          </p>
        </div>
      </Modal>

      <Modal
        open={!!success}
        onOpenChange={(o) => {
          if (!o) setSuccess(null);
        }}
        title={success?.title ?? ""}
        cancel={false}
        ok="Done"
        onOk={() => setSuccess(null)}
      >
        <div className="empty" style={{ padding: 10 }}>
          <div className="empty__art" style={{ background: "var(--ok-tint)", color: "var(--ok)" }}>
            <Icon name="check" size="lg" />
          </div>
          <p>{success?.body}</p>
        </div>
      </Modal>

      <Modal
        open={taxOpen}
        onOpenChange={setTaxOpen}
        title="Tax details"
        desc="Shown on every invoice."
        ok="Save"
        onOk={() => {
          setTaxOpen(false);
          toast("Tax details saved");
        }}
      >
        <div className="stack">
          <div className="field">
            <label htmlFor="tn">Legal company name</label>
            <Input id="tn" defaultValue={user?.company ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="ntn">NTN / tax number</label>
            <Input
              id="ntn"
              placeholder="e.g. 1234567-8"
              inputMode="numeric"
              value={ntn}
              onChange={(e) => setNtn(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ad">Billing address</label>
            <textarea
              className="textarea"
              id="ad"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}

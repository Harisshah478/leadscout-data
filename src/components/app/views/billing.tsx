"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Input, Progress } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Kpi, Kpis } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { date, n, rs } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { PAYMENT_EMAIL, paymentAccount, paymentMailto, type PlacedOrder } from "@/lib/payment";
import { ANNUAL_OFF, packs, type Pack, type Plan } from "@/lib/plans";
import { useLivePlans } from "@/lib/plans-live";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage, text } from "@/lib/supabase/queries";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";

const METHODS = [
  ["JazzCash", "Mobile wallet · verified manually"],
  ["Easypaisa", "Mobile wallet · verified manually"],
  ["Bank transfer", "IBFT · verified manually"],
] as const;

function Chart({ data, labels }: { data: number[]; labels: string[] }) {
  const W = 640;
  const H = 220;
  const pl = 40;
  const pr = 10;
  const pt = 12;
  const pb = 26;
  const max = Math.max(1, ...data) * 1.1;
  const count = data.length;
  const x = (i: number) => pl + (i * (W - pl - pr)) / Math.max(1, count - 1);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / max);
  const d = data.map((v, j) => `${j ? "L" : "M"}${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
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
  const unlocked = useWorkspace((s) => s.unlocked);
  const billing = useWorkspace((s) => s.billing);
  const annual = billing.annual;

  const planId = user?.plan || "free";
  const livePlans = useLivePlans();
  const shownPlans = livePlans.filter((p) => p.id !== "payg");
  const plan = livePlans.find((p) => p.id === planId) ?? livePlans[0];

  const [checkout, setCheckout] = useState<"pack" | "plan" | "method" | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [targetPlan, setTargetPlan] = useState<Plan | null>(null);
  const [selPack, setSelPack] = useState(1);
  const [method, setMethod] = useState(billing.method);
  const [coupon, setCoupon] = useState("");
  const [disc, setDisc] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [invoiceTick, setInvoiceTick] = useState(0);
  const [taxOpen, setTaxOpen] = useState(false);
  const [legal, setLegal] = useState(user?.settings?.tax?.legal ?? user?.company ?? "");
  const [ntn, setNtn] = useState(user?.settings?.tax?.ntn ?? "");
  const [address, setAddress] = useState(user?.settings?.tax?.address ?? "");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceState, setInvoiceState] = useState<{ loading: boolean; error: string | null }>({
    loading: true,
    error: null,
  });

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user?.id) {
      return;
    }
    let alive = true;
    supabase
      .from("orders")
      .select("id,amount,method,status,ts,created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setInvoiceState({ loading: false, error: errorMessage(error) });
          return;
        }
        setInvoices(
          ((data ?? []) as Record<string, unknown>[]).map((row) => {
            const ts = Number(row.ts);
            const created = Date.parse(text(row.created_at));
            return {
              id: text(row.id),
              date: Number.isFinite(ts) && ts > 0 ? ts : Number.isFinite(created) ? created : 0,
              amt: Number(row.amount) || 0,
              st: text(row.status, "Paid"),
              m: text(row.method, "Card"),
            };
          }),
        );
        setInvoiceState({ loading: false, error: null });
      });
    return () => {
      alive = false;
    };
  }, [user?.id, invoiceTick]);

  const now = useClientNow();
  const labels = Array.from({ length: 30 }, (_, j) => {
    const d = new Date((now || 0) - (29 - j) * 864e5);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });
  const daily = Array.from({ length: 30 }, () => 0);
  if (now) {
    for (const ts of Object.values(unlocked)) {
      if (!Number.isFinite(ts) || ts <= 0) continue;
      const idx = 29 - Math.floor((now - ts) / 864e5);
      if (idx >= 0 && idx < 30) daily[idx] += 1;
    }
  }
  const hasUsage = now > 0 && daily.some((v) => v > 0);
  const monthStart = now ? new Date(now) : null;
  if (monthStart) {
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
  }
  const used = monthStart
    ? Object.values(unlocked).filter((ts) => Number.isFinite(ts) && ts >= monthStart.getTime())
        .length
    : 0;
  const allow = plan.credits ?? (planId === "free" ? 100 : 0);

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
  ];

  const preferredMethod = METHODS.some(([m]) => m === billing.method) ? billing.method : "JazzCash";

  function openCheckout(kind: "pack" | "plan" | "method", p: Plan | null = null) {
    setCheckout(kind);
    setTargetPlan(p);
    setSelPack(1);
    setMethod(preferredMethod);
    setCoupon("");
    setDisc(0);
    setAppliedCoupon("");
  }

  const pack: Pack = packs[selPack] ?? packs[1];
  const price =
    checkout === "plan" && targetPlan
      ? annual
        ? (targetPlan.monthly ?? 0) * (1 - ANNUAL_OFF) * 12
        : (targetPlan.monthly ?? 0)
      : pack.rs;
  const discount = Math.round(price * disc);

  async function confirmCheckout() {
    if (!checkout) return;
    if (checkout === "method") {
      useWorkspace.setState((s) => ({ billing: { ...s.billing, method } }));
      setCheckout(null);
      toast("Preferred payment method saved");
      return;
    }
    if (checkout === "plan" && !targetPlan) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("Sign in again to place your order.", { bad: true });
      return;
    }
    const { data, error } = await supabase.rpc("create_payment_order", {
      p_kind: checkout === "plan" ? "plan" : "pack",
      p_item: checkout === "plan" ? targetPlan!.id : String(pack.rs),
      p_method: method,
      p_coupon: appliedCoupon,
      p_annual: checkout === "plan" ? annual : false,
    });
    const row = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    if (error || !row) {
      toast(`Couldn't create your order: ${error ? errorMessage(error) : "unknown error"}`, {
        bad: true,
      });
      return;
    }
    const order: PlacedOrder = {
      id: text(row.id),
      kind: text(row.kind, "Order"),
      item: text(row.item),
      amount: Number(row.amount) || 0,
      list_price: Number(row.list_price) || 0,
      discount: Number(row.discount) || 0,
      coupon: text(row.coupon) || undefined,
      credits: Number(row.credits) || 0,
      method: text(row.method, method),
      plan: text(row.plan) || undefined,
      plan_name: text(row.plan_name) || undefined,
      annual: row.annual === true,
      months: Number(row.months) || 1,
    };
    setCheckout(null);
    setPlaced(order);
    setInvoiceTick((t) => t + 1);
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
              "1 credit per unlock"
            )
          }
          icon="coins"
        />
        <Kpi
          label="Unlocked this cycle"
          value={n(used)}
          foot={
            allow ? (
              <Progress className="grow" value={Math.min(100, Math.round((used / allow) * 100))} />
            ) : (
              "contacts"
            )
          }
          icon="chart"
        />
        <Kpi
          label="Preferred method"
          value={preferredMethod}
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
          {hasUsage ? (
            <Chart data={daily} labels={labels} />
          ) : (
            <p className="muted" style={{ padding: "12px 0" }}>
              No credit usage in the last 30 days.
            </p>
          )}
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
          {shownPlans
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
                      : shownPlans.indexOf(p) > shownPlans.indexOf(plan)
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
        {invoiceState.loading ? (
          <p className="muted" style={{ padding: "14px 18px" }}>
            Loading invoices…
          </p>
        ) : invoiceState.error ? (
          <EmptyState
            icon="help"
            title="Couldn't load invoices"
            desc={invoiceState.error}
          />
        ) : (
          <DataTable
            rows={invoices}
            cols={invCols}
            compact
            empty={
              <EmptyState
                icon="card"
                title="No invoices yet"
                desc="Orders you place will appear here with their payment status."
              />
            }
          />
        )}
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
        ok={checkout === "method" ? "Save method" : "Place order"}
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
                {targetPlan.seats > 1 ? "s" : ""}. Your plan switches and credits are added once we
                confirm your payment.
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
                  onChange={(e) => {
                    setCoupon(e.target.value);
                    if (appliedCoupon && e.target.value.trim().toUpperCase() !== appliedCoupon) {
                      setAppliedCoupon("");
                      setDisc(0);
                    }
                  }}
                />
                <button
                  className="btn btn--secondary btn--sm"
                  type="button"
                  disabled={couponBusy || !coupon.trim()}
                  onClick={async () => {
                    const code = coupon.trim().toUpperCase();
                    const supabase = getSupabaseBrowserClient();
                    if (!supabase) {
                      toast("Sign in again to check coupons.", { bad: true });
                      return;
                    }
                    setCouponBusy(true);
                    const { data, error } = await supabase.rpc("validate_coupon", { p_code: code });
                    setCouponBusy(false);
                    const row = Array.isArray(data) ? (data[0] as { code?: string; off?: number } | undefined) : undefined;
                    const off = Number(row?.off) || 0;
                    if (error || !row || off <= 0) {
                      setDisc(0);
                      setAppliedCoupon("");
                      toast("That code isn't valid", { bad: true });
                      return;
                    }
                    setDisc(off / 100);
                    setAppliedCoupon(String(row.code ?? code).toUpperCase());
                    toast(`${row.code ?? code} applied: ${off}% off`);
                  }}
                >
                  {couponBusy ? "Checking…" : "Apply"}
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
            <Icon name="lock" size="sm" />
            {checkout === "method"
              ? "Saved on this device and used as the default at checkout."
              : "No online charge is made here. Placing an order gives you payment instructions; credits are added once we verify your payment."}
          </p>
        </div>
      </Modal>

      <Modal
        open={!!placed}
        onOpenChange={(o) => {
          if (!o) setPlaced(null);
        }}
        title="Order created — send payment"
        desc={placed ? `Order ${placed.id} · ${rs(placed.amount)} via ${placed.method}` : undefined}
        cancel={false}
        ok="Done"
        onOk={() => setPlaced(null)}
      >
        {placed && (
          <div className="stack">
            <div className="calc__out">
              <div className="row row--between">
                <span>Order ID</span>
                <b className="mono">{placed.id}</b>
              </div>
              <div className="row row--between">
                <span>{placed.kind}</span>
                <b>{rs(placed.amount)}</b>
              </div>
              {placed.discount ? (
                <div className="row row--between">
                  <span>Coupon{placed.coupon ? ` ${placed.coupon}` : ""}</span>
                  <b style={{ color: "var(--ok)" }}>−{rs(placed.discount)}</b>
                </div>
              ) : null}
              {placed.credits > 0 && (
                <div className="row row--between">
                  <span>Credits after confirmation</span>
                  <b>{n(placed.credits)}</b>
                </div>
              )}
            </div>
            {paymentAccount(placed.method) ? (
              <div className="callout callout--info">
                <Icon name="card" />
                <span style={{ whiteSpace: "pre-line" }}>
                  <b>{placed.method} account</b>
                  {"\n"}
                  {paymentAccount(placed.method)}
                </span>
              </div>
            ) : (
              <div className="callout callout--info">
                <Icon name="mail" />
                <span>
                  Email <b>{PAYMENT_EMAIL}</b> with order <span className="mono">{placed.id}</span>{" "}
                  to get the {placed.method} account details.
                </span>
              </div>
            )}
            <ol className="hint" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
              <li>
                Send <b>{rs(placed.amount)}</b> via {placed.method} and put{" "}
                <span className="mono">{placed.id}</span> in the reference or note.
              </li>
              <li>
                Email your payment screenshot or transaction ID to <b>{PAYMENT_EMAIL}</b>.
              </li>
              <li>
                We verify the payment, mark the order Paid and add your{" "}
                {placed.credits > 0 ? `${n(placed.credits)} credits` : "order"} to the workspace.
              </li>
            </ol>
            <a className="btn btn--primary btn--block" href={paymentMailto(placed, user?.email)}>
              <Icon name="mail" size="sm" />
              Email {PAYMENT_EMAIL}
            </a>
            <p className="hint" style={{ margin: 0 }}>
              This order stays pending until payment is confirmed. You can track its status under
              Invoices.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={taxOpen}
        onOpenChange={setTaxOpen}
        title="Tax details"
        desc="Saved to your workspace for future invoices."
        ok="Save"
        onOk={async () => {
          const supabase = getSupabaseBrowserClient();
          if (!supabase) {
            toast("Sign in again to save tax details.", { bad: true });
            return;
          }
          const tax = { legal: legal.trim(), ntn: ntn.trim(), address: address.trim() };
          const settings = { ...(user?.settings ?? {}), tax };
          const { error } = await supabase.rpc("update_workspace", {
            p_name: null,
            p_extra: { settings },
          });
          if (error) {
            toast(`Couldn't save tax details: ${errorMessage(error)}`, { bad: true });
            return;
          }
          useSession.setState((s) => (s.user ? { user: { ...s.user, settings } } : s));
          setTaxOpen(false);
          toast("Tax details saved");
        }}
      >
        <div className="stack">
          <div className="field">
            <label htmlFor="tn">Legal company name</label>
            <Input id="tn" value={legal} onChange={(e) => setLegal(e.target.value)} />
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

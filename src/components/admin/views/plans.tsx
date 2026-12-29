"use client";

import { useState } from "react";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { Callout, Field, Input, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n, rs } from "@/lib/format";
import { packs } from "@/lib/plans";
import { useAdmin, type Coupon } from "@/stores/admin";

export function PlansView() {
  const toast = useToast();
  const {
    plans,
    coupons,
    dirty,
    updatePlan,
    togglePlanLive,
    publishPlans,
    toggleCoupon,
    addCoupon,
  } = useAdmin();

  const [publishOpen, setPublishOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [code, setCode] = useState("");
  const [off, setOff] = useState(20);
  const [limit, setLimit] = useState("");
  const [ends, setEnds] = useState("");
  const [badCode, setBadCode] = useState(false);

  const couponCols: Col<Coupon & { id: string }>[] = [
    {
      key: "code",
      label: "Code",
      render: (c) => (
        <span className="mono">
          <b>{c.code}</b>
        </span>
      ),
    },
    { key: "off", label: "Discount", render: (c) => `${c.off}%` },
    {
      key: "uses",
      label: "Used",
      cls: "c-num",
      render: (c) => `${c.uses}${c.limit ? " / " + c.limit : ""}`,
    },
    { key: "ends", label: "Ends", cls: "hide-sm", render: (c) => c.ends },
    {
      key: "on",
      label: "Active",
      sortable: false,
      render: (c) => (
        <Switch
          checked={c.on}
          srLabel={`Active ${c.code}`}
          onChange={(v) => {
            void toggleCoupon(c.code, v).then((res) => {
              if (!res.ok) toast(res.error ?? "Couldn't update coupon", { bad: true });
            });
          }}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Plans & pricing"
        desc="Changes apply to new subscriptions. Existing customers keep their price until renewal."
        actions={
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => (dirty ? setPublishOpen(true) : toast("No changes to publish"))}
          >
            <Icon name="check" />
            Publish changes
          </button>
        }
      />

      <Callout tone="info" icon="help">
        These values are published from the database and drive the public pricing page and in-app
        billing. Pay as you go stays anchored at Rs 0.50 per credit.
      </Callout>

      <section className="card">
        <div className="card__hd">
          <h2>Plans</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Price / month (Rs)</th>
                <th>Credits / month</th>
                <th>Seats</th>
                <th>Per credit</th>
                <th>Live</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => {
                const fixed = p.id === "free" || p.id === "payg";
                return (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                    </td>
                    <td>
                      {fixed ? (
                        <span className="muted">{p.id === "free" ? "0" : "Packs"}</span>
                      ) : (
                        <Input
                          className="input--sm mono"
                          type="number"
                          min={0}
                          step={100}
                          style={{ width: 120 }}
                          aria-label={`${p.name} price`}
                          value={p.monthly}
                          onChange={(e) => {
                            const v = Math.max(0, +e.target.value || 0);
                            if (p.credits && v / p.credits > 0.5) {
                              toast(
                                "Careful: that's more per credit than pay as you go (Rs 0.50)",
                                { bad: true },
                              );
                            }
                            updatePlan(p.id, "monthly", v);
                          }}
                        />
                      )}
                    </td>
                    <td>
                      {p.id === "payg" ? (
                        <span className="muted">–</span>
                      ) : (
                        <Input
                          className="input--sm mono"
                          type="number"
                          min={0}
                          step={100}
                          style={{ width: 120 }}
                          aria-label={`${p.name} credits`}
                          value={p.credits}
                          onChange={(e) =>
                            updatePlan(p.id, "credits", Math.max(0, +e.target.value || 0))
                          }
                        />
                      )}
                    </td>
                    <td>{p.seats}</td>
                    <td className="mono">
                      {p.monthly && p.credits
                        ? "Rs " + (p.monthly / p.credits).toFixed(2)
                        : p.id === "payg"
                          ? "Rs 0.50"
                          : "–"}
                    </td>
                    <td>
                      <Switch
                        checked={p.live}
                        srLabel={`${p.name} live`}
                        onChange={(v) => togglePlanLive(p.id, v)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card__hd">
          <h2 className="grow">Coupons</h2>
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => {
              setCode("");
              setOff(20);
              setLimit("");
              setEnds("");
              setBadCode(false);
              setNewOpen(true);
            }}
          >
            <Icon name="plus" size="sm" />
            New coupon
          </button>
        </div>
        <DataTable rows={coupons.map((c) => ({ ...c, id: c.code }))} cols={couponCols} compact />
      </section>

      <section className="card">
        <div className="card__hd">
          <h2>Credit packs</h2>
        </div>
        <ul className="list">
          {packs.map((k) => (
            <li key={k.rs}>
              <b className="mono">{rs(k.rs)}</b>
              <span className="grow">
                {n(k.credits)} credits{k.bonus ? " · " + k.bonus : ""}
              </span>
              <span className="muted mono">Rs {(k.rs / k.credits).toFixed(2)}/credit</span>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        title="Publish pricing changes?"
        desc="New prices show on the pricing page and billing screen right away. Existing subscribers are not affected until renewal."
        ok="Publish"
        onOk={async () => {
          const res = await publishPlans();
          if (!res.ok) {
            toast(res.error ?? "Couldn't publish pricing", { bad: true });
            return;
          }
          setPublishOpen(false);
          toast("Pricing published");
        }}
      />

      <Modal
        open={newOpen}
        onOpenChange={setNewOpen}
        title="New coupon"
        ok="Create coupon"
        onOk={async () => {
          const clean = code
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");
          if (!clean || coupons.some((c) => c.code === clean)) {
            setBadCode(true);
            toast(clean ? "That code already exists" : "Enter a code", { bad: true });
            return;
          }
          const res = await addCoupon({
            code: clean,
            off: Math.min(90, Math.max(1, +off || 10)),
            uses: 0,
            limit: +limit || null,
            ends: ends || "–",
            on: true,
          });
          if (!res.ok) {
            toast(res.error ?? "Couldn't create coupon", { bad: true });
            return;
          }
          setNewOpen(false);
          toast(`Coupon ${clean} created`);
        }}
      >
        <div className="stack">
          <div className="grid-2">
            <Field label="Code" htmlFor="cc">
              <Input
                id="cc"
                className="mono"
                maxLength={20}
                placeholder="SUMMER20"
                aria-invalid={badCode || undefined}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setBadCode(false);
                }}
              />
            </Field>
            <Field label="% off" htmlFor="co">
              <Input
                id="co"
                type="number"
                min={1}
                max={90}
                value={off}
                onChange={(e) => setOff(+e.target.value)}
              />
            </Field>
          </div>
          <div className="grid-2">
            <Field label="Max uses" htmlFor="cl">
              <Input
                id="cl"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </Field>
            <Field label="Ends" htmlFor="ce">
              <Input id="ce" type="date" value={ends} onChange={(e) => setEnds(e.target.value)} />
            </Field>
          </div>
        </div>
      </Modal>
    </>
  );
}

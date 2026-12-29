"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { n, usd } from "@/lib/format";
import { ANNUAL_OFF, money, packs, PKR_PER_USD } from "@/lib/plans";
import { useLivePlans } from "@/lib/plans-live";

type Cur = "PKR" | "USD";

function perUnit(pkr: number, cur: Cur, decimals = 2): string {
  return cur === "USD" ? usd(pkr / PKR_PER_USD) : `Rs ${pkr.toFixed(decimals)}`;
}

export function PricingPlans() {
  const [annual, setAnnual] = useState(true);
  const [cur, setCur] = useState<Cur>("PKR");
  const [vol, setVol] = useState(5000);
  const plans = useLivePlans();
  const payg = plans.find((p) => p.monthly === null);
  const paygRate = payg?.perCredit ?? 0.5;

  const tiers = plans.map((p) => {
    let price: React.ReactNode;
    let per = "";
    let was: string | null = null;

    if (p.monthly === null) {
      price = (
        <>
          {money(500, cur)}
          <small>pack</small>
        </>
      );
      per = `${perUnit(p.perCredit ?? 0.5, cur)} per credit, never expires`;
    } else if (p.monthly === 0) {
      price = money(0, cur);
      per = "Free forever, 1 seat";
    } else {
      const m = annual ? p.monthly * (1 - ANNUAL_OFF) : p.monthly;
      price = (
        <>
          {money(m, cur)}
          <small>/ month</small>
        </>
      );
      if (annual) {
        was = money(p.monthly, cur);
        per = `Billed yearly · you save ${money(p.monthly * ANNUAL_OFF * 12, cur)} a year`;
      } else {
        per = `${perUnit(m / (p.credits ?? 1), cur)} per credit · billed monthly`;
      }
    }

    const href =
      p.id === "business" ? "/contact" : `/signup?plan=${p.id}${annual ? "&billing=annual" : ""}`;

    return (
      <article
        className={p.popular ? "ptier is-pop" : "ptier"}
        aria-label={`${p.name} plan`}
        key={p.id}
      >
        {p.popular && <span className="ptier__tag">Most popular</span>}
        <h3>{p.name}</h3>
        <p className="for">{p.for}</p>
        {was && <span className="was">{was}</span>}
        <div className="price">{price}</div>
        <div className="per">{per}</div>
        <Link
          className={`btn ${p.popular ? "btn--primary" : "btn--secondary"} btn--block`}
          href={href}
        >
          {p.cta}
        </Link>
        <ul>
          {p.feats.map((f) => (
            <li key={f}>
              <Icon name="check" size="sm" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </article>
    );
  });

  const packCards = packs.map((k) => (
    <div className={k.best ? "card plan is-pop" : "card plan"} key={k.rs}>
      {k.best && <span className="plan__tag badge badge--brand">Best value</span>}
      <div className="price">{money(k.rs, cur)}</div>
      <div>
        <b className="mono">{n(k.credits)}</b> credits
      </div>
      <div className="muted">
        {k.bonus ? `${k.bonus} · ` : ""}
        {perUnit(k.rs / k.credits, cur)} per credit
      </div>
      <Link className="btn btn--secondary btn--block" href={`/signup?pack=${k.rs}`}>
        Buy pack
      </Link>
    </div>
  ));

  // cost calculator: recommends the cheapest option for the volume
  const paygCost = vol * paygRate;
  const options: { name: string; cost: number }[] = [{ name: "Pay as you go", cost: paygCost }];
  for (const p of plans) {
    if (typeof p.monthly === "number" && p.monthly > 0 && vol <= (p.credits ?? 0)) {
      options.push({
        name: p.name + (annual ? " (yearly)" : ""),
        cost: p.monthly * (annual ? 1 - ANNUAL_OFF : 1),
      });
    }
  }
  options.sort((a, b) => a.cost - b.cost);
  const best = options[0];
  const saving = best.cost < paygCost;

  return (
    <>
      <section className="wrap" aria-labelledby="plans-t">
        <h2 className="sr-only" id="plans-t">
          Plans
        </h2>
        <div className="pricing-top">
          <div className="seg" role="group" aria-label="Billing period">
            <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>
              Monthly
            </button>
            <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
              Yearly <span className="save">2+ months free</span>
            </button>
          </div>
          <div className="seg" role="group" aria-label="Currency">
            <button type="button" aria-pressed={cur === "PKR"} onClick={() => setCur("PKR")}>
              PKR
            </button>
            <button type="button" aria-pressed={cur === "USD"} onClick={() => setCur("USD")}>
              USD
            </button>
          </div>
        </div>
        <div className="ptiers ptiers--5">{tiers}</div>
        <p className="muted" style={{ textAlign: "center", marginTop: 16 }}>
          Prices exclude applicable taxes. USD prices are shown at an indicative rate of Rs 280 =
          $1.
        </p>
      </section>

      <section className="section" id="calc" aria-labelledby="calc-t">
        <div className="wrap">
          <div className="card calc">
            <div className="stack">
              <span className="eyebrow">Cost calculator</span>
              <h2
                id="calc-t"
                style={{
                  font: "800 28px/1.1 var(--display)",
                  letterSpacing: "-.03em",
                }}
              >
                How many contacts do you need a month?
              </h2>
              <label className="label" htmlFor="vol">
                Contacts per month: <b className="mono">{n(vol)}</b>
              </label>
              <input
                type="range"
                id="vol"
                min={500}
                max={150000}
                step={500}
                value={vol}
                onChange={(e) => setVol(Number(e.target.value))}
              />
              <div className="row row--between muted" style={{ fontSize: 12.5 }} aria-hidden="true">
                <span>500</span>
                <span>150,000</span>
              </div>
            </div>
            <div className="calc__out" aria-live="polite">
              <div className="row row--between">
                <span>Best option</span>
                <b id="calc-best">{best.name}</b>
              </div>
              <div className="row row--between">
                <span>Your cost</span>
                <b id="calc-cost">{money(best.cost, cur)} / month</b>
              </div>
              <div className="row row--between">
                <span>Effective price</span>
                <b id="calc-per">{perUnit(best.cost / vol, cur)} per contact</b>
              </div>
              <p className="callout callout--ok" id="calc-save">
                {saving
                  ? `Saves ${money(paygCost - best.cost, cur)} a month vs pay as you go`
                  : "No subscription needed at this volume"}
              </p>
              <Link className="btn btn--primary btn--block" href="/signup">
                Start with 100 free credits
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--sub" id="packs" aria-labelledby="packs-t">
        <div className="wrap">
          <div className="sh sh--c">
            <span className="eyebrow">No subscription</span>
            <h2 id="packs-t">Credit packs that never expire</h2>
            <p>Buy once, use whenever. Bigger packs include bonus credits.</p>
          </div>
          <div className="plans">{packCards}</div>
        </div>
      </section>
    </>
  );
}

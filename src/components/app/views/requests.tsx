"use client";

import { useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { Callout, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page";
import { date, n, rs } from "@/lib/format";
import { useClientNow } from "@/lib/now";
import { useWorkspace } from "@/stores/workspace";

export function RequestsView() {
  const toast = useToast();
  const now = useClientNow();
  const delivered = now ? date(now - 864e5) : "";
  const [who, setWho] = useState("");
  const [count, setCount] = useState(500);
  const [fmt, setFmt] = useState("CSV");
  const [bad, setBad] = useState(false);

  const value = Math.max(0, +count || 0);

  return (
    <>
      <PageHeader
        title="Done-for-you lists"
        desc="Tell us who you need. Our team sources, verifies and delivers the list in 1–2 business days at Rs 1 per contact."
      />
      <div className="grid-main">
        <section className="card">
          <form
            className="card__bd stack"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (who.trim().length < 10) {
                setBad(true);
                toast("Describe the audience in a sentence or two", { bad: true });
                return;
              }
              useWorkspace.getState().log(`Requested a done-for-you list of ${value}`, "inbox");
              toast("Request placed. We'll confirm scope within 1 business hour.");
              setWho("");
              setBad(false);
            }}
          >
            <div className="field">
              <label htmlFor="rw">Who should be on the list?</label>
              <textarea
                className="textarea"
                id="rw"
                placeholder="e.g. Purchase managers at garment exporters in Sialkot and Lahore, 50+ employees"
                required
                aria-invalid={bad || undefined}
                value={who}
                onChange={(e) => {
                  setWho(e.target.value);
                  setBad(false);
                }}
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="rc">How many contacts?</label>
                <Input
                  id="rc"
                  type="number"
                  min={50}
                  max={20000}
                  step={50}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="rf">Delivery format</label>
                <Select id="rf" value={fmt} onChange={(e) => setFmt(e.target.value)}>
                  <option>CSV</option>
                  <option>Excel</option>
                  <option>Google Sheets</option>
                </Select>
              </div>
            </div>
            <Callout icon="coins">
              <span>
                Estimated <b>{rs(value)}</b> for {n(value)} verified contacts. You only pay for
                contacts delivered.
              </span>
            </Callout>
            <button className="btn btn--primary" type="submit">
              Place request
            </button>
          </form>
        </section>
        <section className="card">
          <div className="card__hd">
            <h2>Your requests</h2>
          </div>
          <ul className="list">
            <li>
              <div className="grow">
                <b>Hospital administrators, Karachi</b>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  180 contacts{delivered ? ` · delivered ${delivered}` : ""}
                </div>
              </div>
              <span className="badge badge--ok">Delivered</span>
            </li>
            <li>
              <div className="grow">
                <b>SaaS marketing managers, Dubai</b>
                <div className="progress" style={{ marginTop: 6 }}>
                  <i style={{ width: "85%" }} />
                </div>
              </div>
              <span className="badge badge--info">Verifying</span>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}

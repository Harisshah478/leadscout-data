"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { Callout, Progress } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { n } from "@/lib/format";
import { useWorkspace } from "@/stores/workspace";

const MAP_OPTS = [
  "Full name",
  "First name",
  "Last name",
  "Company",
  "Domain",
  "Email",
  "LinkedIn URL",
  "Ignore",
];

function guess(h: string): string {
  const s = h.toLowerCase();
  if (/mail/.test(s)) return "Email";
  if (/domain|website|url/.test(s)) return "Domain";
  if (/company|org/.test(s)) return "Company";
  if (/first/.test(s)) return "First name";
  if (/last/.test(s)) return "Last name";
  if (/name/.test(s)) return "Full name";
  if (/linkedin/.test(s)) return "LinkedIn URL";
  return "Ignore";
}

interface Parsed {
  name: string;
  head: string[];
  rows: number;
  mapping: string[];
}

export function EnrichView() {
  const toast = useToast();
  const credits = useWorkspace((s) => s.credits);
  const [drag, setDrag] = useState(false);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [fields, setFields] = useState<boolean[]>([true, true, true, false]);
  const [pct, setPct] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function read(f: File) {
    if (!/\.csv$/i.test(f.name)) return toast("Please choose a .csv file", { bad: true });
    if (f.size > 5e6)
      return toast("That file is over 5 MB. Split it and try again.", { bad: true });
    const r = new FileReader();
    r.onload = () => {
      const lines = String(r.result)
        .split(/\r?\n/)
        .filter((x) => x.trim());
      if (lines.length < 2) return toast("The file has no data rows", { bad: true });
      const head = lines[0]
        .split(",")
        .map((h) => h.replace(/^"|"$/g, "").trim())
        .slice(0, 12);
      setParsed({
        name: f.name,
        head,
        rows: lines.length - 1,
        mapping: head.map(guess),
      });
      setPct(null);
      setDone(false);
    };
    r.readAsText(f.slice(0, 2e6));
  }

  const est = parsed ? Math.round(parsed.rows * 0.86) : 0;

  function run() {
    if (!parsed || timer.current) return;
    let p = 0;
    setPct(0);
    timer.current = setInterval(() => {
      p = Math.min(100, p + 9);
      setPct(p);
      if (p >= 100) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        const st = useWorkspace.getState();
        st.addCredits(-est);
        st.log(`Enriched ${parsed.name} (${est} credits)`, "upload");
        setDone(true);
      }
    }, 180);
  }

  return (
    <>
      <PageHeader
        title="Enrich a file"
        desc="Upload names, emails or domains. We fill in the gaps and only charge for rows we enrich."
      />
      <div className="grid-main">
        <section className="card">
          <div className="card__bd stack" id="enr">
            <label
              className="empty"
              id="drop"
              htmlFor="file"
              style={{
                border: `2px dashed ${drag ? "var(--brand)" : "var(--line-strong)"}`,
                borderRadius: "var(--r-lg)",
                cursor: "pointer",
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                const f = e.dataTransfer.files[0];
                if (f) read(f);
              }}
            >
              <div className="empty__art">
                <Icon name="upload" size="lg" />
              </div>
              <h3>Drop a CSV here or click to choose</h3>
              <p>Up to 10,000 rows. Columns like name, company, domain, email or LinkedIn URL.</p>
              <input
                type="file"
                id="file"
                accept=".csv,text/csv"
                className="sr-only"
                ref={fileRef}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) read(f);
                }}
              />
            </label>

            {parsed && (
              <div id="map">
                <Callout tone="info" icon="file">
                  <span>
                    <b>{parsed.name}</b> · {n(parsed.rows)} rows
                  </span>
                </Callout>
                <h3 style={{ fontSize: 14, marginTop: 6 }}>Map your columns</h3>
                <div className="table-wrap">
                  <table className="table table--compact">
                    <thead>
                      <tr>
                        <th>Your column</th>
                        <th>Means</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.head.map((h, i) => (
                        <tr key={`${h}-${i}`}>
                          <td>
                            <b>{h}</b>
                          </td>
                          <td>
                            <select
                              className="select input--sm"
                              aria-label={`Mapping for ${h}`}
                              value={parsed.mapping[i]}
                              onChange={(e) =>
                                setParsed((s) =>
                                  s
                                    ? {
                                        ...s,
                                        mapping: s.mapping.map((m, j) =>
                                          j === i ? e.target.value : m,
                                        ),
                                      }
                                    : s,
                                )
                              }
                            >
                              {MAP_OPTS.map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="field">
                  <span className="label">Add these fields</span>
                  <div className="row row--wrap" style={{ gap: 14 }}>
                    {[
                      "Work email",
                      "Mobile / WhatsApp",
                      "Job title",
                      "Company size & industry",
                    ].map((label, i) => (
                      <label className="check" key={label}>
                        <input
                          type="checkbox"
                          checked={fields[i]}
                          onChange={(e) =>
                            setFields((a) => a.map((v, j) => (j === i ? e.target.checked : v)))
                          }
                        />{" "}
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
                <Callout icon="coins">
                  <span>
                    Estimated <b>{n(est)} credits</b> (about 86% match rate). You have {n(credits)}.
                    Rows we can&apos;t enrich are free.
                  </span>
                </Callout>
                <div className="row">
                  {!done ? (
                    <button
                      className="btn btn--primary"
                      type="button"
                      disabled={est > credits || pct !== null}
                      onClick={run}
                    >
                      Enrich {n(parsed.rows)} rows
                    </button>
                  ) : (
                    <Callout tone="ok" icon="check">
                      <span>
                        Done. {n(est)} of {n(parsed.rows)} rows enriched. In the real app the file
                        downloads here.
                      </span>
                    </Callout>
                  )}
                  {est > credits && (
                    <Link className="btn btn--secondary" href="/app/billing">
                      Buy credits
                    </Link>
                  )}
                </div>
                {pct !== null && !done && (
                  <div className="stack" style={{ gap: 6, marginTop: 6 }}>
                    <div className="row row--between">
                      <span>Enriching… {pct}%</span>
                      <span className="muted num">
                        {n(Math.round((parsed.rows * pct) / 100))} / {n(parsed.rows)}
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="stack">
          <section className="card">
            <div className="card__hd">
              <h2>How it works</h2>
            </div>
            <ol className="timeline" style={{ paddingTop: 14 }}>
              <li>
                Upload<small>Your file is read in the browser for this preview.</small>
              </li>
              <li>
                Map columns<small>We guess the mapping; you confirm.</small>
              </li>
              <li>
                See the cost<small>Only rows we can enrich are charged.</small>
              </li>
              <li>
                Download<small>Same file back, with new columns.</small>
              </li>
            </ol>
          </section>
          <section className="card">
            <div className="card__hd">
              <h2>Recent jobs</h2>
            </div>
            <ul className="list">
              <li>
                <Icon name="file" />
                <div className="grow">
                  <b>expo-visitors.csv</b>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    412 rows · 371 enriched (90%)
                  </div>
                </div>
                <span className="badge badge--ok">Done</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}

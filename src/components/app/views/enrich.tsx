"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { Callout } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { n } from "@/lib/format";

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
  const [drag, setDrag] = useState(false);
  const [parsed, setParsed] = useState<Parsed | null>(null);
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
    };
    r.readAsText(f.slice(0, 2e6));
  }

  return (
    <>
      <PageHeader
        title="Enrich a file"
        desc="Upload a CSV to preview column mapping. Automated enrichment isn't connected yet."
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
                <Callout tone="warn" icon="help">
                  <span>
                    This CSV is only previewed in your browser. No credits were charged and no file
                    was uploaded. Need enriched contacts now?{" "}
                    <Link href="/app/requests">Place a done-for-you request</Link>.
                  </span>
                </Callout>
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
                Map columns<small>We guess the mapping so you can check it.</small>
              </li>
              <li>
                Enrichment<small>Automated enrichment is coming soon.</small>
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
            <EmptyState
              icon="upload"
              title="No jobs yet"
              desc="Enrichment jobs will appear here when automated processing is available."
            />
          </section>
        </aside>
      </div>
    </>
  );
}

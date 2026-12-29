"use client";

import { useRef, useState } from "react";
import { useActions } from "@/components/app/actions";
import { useToast } from "@/components/overlays/toast";
import { Callout } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { enrichInputs, parseCsv, quote } from "@/lib/csv";
import { n } from "@/lib/format";
import { fetchPeopleByIds, matchRows } from "@/lib/supabase/queries";
import { useWorkspace } from "@/stores/workspace";

const MAX_ROWS = 5000;
const ADDED = ["Title", "Company", "Domain", "City", "Country", "Email", "Email status", "Phone", "LinkedIn"];

const MAP_OPTS = [
  "Full name",
  "First name",
  "Last name",
  "Company",
  "Domain",
  "Email",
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
  if (/linkedin/.test(s)) return "Ignore";
  return "Ignore";
}

interface Parsed {
  name: string;
  head: string[];
  rows: string[][];
  mapping: string[];
}

export function EnrichView() {
  const toast = useToast();
  const [drag, setDrag] = useState(false);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [matches, setMatches] = useState<Record<number, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const { unlock } = useActions();
  const unlocked = useWorkspace((s) => s.unlocked);
  const ids = matches ? [...new Set(Object.values(matches))] : [];
  const cost = ids.filter((id) => !unlocked[id]).length;

  async function findMatches() {
    if (!parsed || busy) return;
    const inputs = enrichInputs(parsed.rows, parsed.mapping);
    if (!inputs.length) {
      toast("Map an Email column, or a name plus a company or domain", { bad: true });
      return;
    }
    setBusy(true);
    const res = await matchRows(inputs);
    setBusy(false);
    if (res.error) {
      toast(`Couldn't match this file: ${res.error}`, { bad: true });
      return;
    }
    setMatches(res.matches);
  }

  async function download() {
    if (!parsed || !matches) return;
    setBusy(true);
    const res = await fetchPeopleByIds(ids);
    setBusy(false);
    if (res.error) {
      toast("Couldn't load the contact details. Try again; you won't be charged twice.", {
        bad: true,
      });
      return;
    }
    const byId = new Map(res.rows.map((p) => [p.id, p]));
    const lines = [[...parsed.head, ...ADDED.map((c) => `LeadScout ${c}`)]];
    parsed.rows.forEach((cells, i) => {
      const p = byId.get(matches[i] ?? "");
      lines.push([
        ...parsed.head.map((_, j) => cells[j] ?? ""),
        ...(p
          ? [p.title, p.company, p.domain, p.city, p.country, p.email, p.emailStatus, p.phone, p.linkedin]
          : ADDED.map(() => "")),
      ]);
    });
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + lines.map((l) => l.map(quote).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = parsed.name.replace(/\.csv$/i, "") + "-enriched.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    useWorkspace.getState().log(`Enriched ${parsed.name}: ${ids.length} contacts`, "upload");
  }

  const fileRef = useRef<HTMLInputElement | null>(null);

  function read(f: File) {
    if (!/\.csv$/i.test(f.name)) return toast("Please choose a .csv file", { bad: true });
    if (f.size > 5e6)
      return toast("That file is over 5 MB. Split it and try again.", { bad: true });
    const r = new FileReader();
    r.onload = () => {
      const lines = parseCsv(String(r.result));
      if (lines.length < 2) return toast("The file has no data rows", { bad: true });
      if (lines.length - 1 > MAX_ROWS)
        return toast(`Upload up to ${n(MAX_ROWS)} rows at a time.`, { bad: true });
      const head = lines[0].map((h) => h.trim());
      setMatches(null);
      setParsed({
        name: f.name,
        head,
        rows: lines.slice(1),
        mapping: head.map(guess),
      });
    };
    r.readAsText(f);
  }

  return (
    <>
      <PageHeader
        title="Enrich a file"
        desc="Upload a CSV and we'll add titles, emails and phone numbers for the people we can match."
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
              <p>Up to 5,000 rows. Include an email column, or a name plus company or domain.</p>
              <input
                type="file"
                id="file"
                accept=".csv,text/csv"
                className="sr-only"
                ref={fileRef}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) read(f);
                  e.target.value = "";
                }}
              />
            </label>

            {parsed && (
              <div id="map">
                <Callout tone="info" icon="file">
                  <span>
                    <b>{parsed.name}</b> · {n(parsed.rows.length)} rows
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
                              onChange={(e) => {
                                setMatches(null);
                                setParsed((s) =>
                                  s
                                    ? {
                                        ...s,
                                        mapping: s.mapping.map((m, j) =>
                                          j === i ? e.target.value : m,
                                        ),
                                      }
                                    : s,
                                );
                              }}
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
                {matches && (
                  <Callout tone={ids.length ? "ok" : "warn"} icon="users">
                    <span>
                      Matched <b>{n(Object.keys(matches).length)}</b> of {n(parsed.rows.length)}{" "}
                      rows.{" "}
                      {ids.length > 0 &&
                        (cost
                          ? `Unlocking the contact details costs ${n(cost)} credits.`
                          : "You have already unlocked them, so the download is free.")}
                    </span>
                  </Callout>
                )}
                <div className="row" style={{ marginTop: 10 }}>
                  {!matches ? (
                    <button
                      className="btn btn--primary"
                      type="button"
                      disabled={busy}
                      onClick={() => void findMatches()}
                    >
                      {busy ? "Matching…" : "Find matches (free)"}
                    </button>
                  ) : (
                    ids.length > 0 && (
                      <button
                        className="btn btn--primary"
                        type="button"
                        disabled={busy}
                        onClick={() => (cost ? unlock(ids, () => void download()) : void download())}
                      >
                        {busy ? "Preparing…" : cost ? "Unlock and download" : "Download"}
                      </button>
                    )
                  )}
                </div>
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
                Upload<small>The file stays in your browser. Only the mapped columns are sent to match.</small>
              </li>
              <li>
                Map columns<small>We guess the mapping so you can check it.</small>
              </li>
              <li>
                Match<small>Finding matches is free. You pay 1 credit per new contact.</small>
              </li>
              <li>
                Download<small>Same file back, with new columns.</small>
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}

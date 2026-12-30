"use client";

import { useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { n } from "@/lib/format";
import { data } from "@/lib/sample-data";

const STOP = ["the", "and", "for", "with", "companies", "company", "at", "in", "of"];
const SYN: Record<string, string> = {
  ceo: "chief executive",
  ceos: "chief executive",
  cto: "chief technology",
  cfo: "chief financial",
  hr: "human resources",
  managers: "manager",
  heads: "head",
  directors: "director",
  founders: "founder",
  developers: "real estate",
  software: "software",
  uk: "united kingdom",
  us: "united states",
  usa: "united states",
  textile: "textiles",
};

const TAGS = [
  "Marketing managers in London",
  "CEOs in New York",
  "Sales directors in Manchester",
  "HR managers in London",
];

function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.includes(w));
}

function match(text: string) {
  const ws = words(text).map((w) => SYN[w] ?? w);
  if (!ws.length) return data.people;
  const scored = data.people.map((p) => {
    const hay =
      `${p.title} ${p.dept} ${p.industry} ${p.city} ${p.country} ${p.seniority}`.toLowerCase();
    const hits = ws.filter((w) => hay.includes(w)).length;
    const title = `${p.title} ${p.dept}`.toLowerCase();
    const titleHits = ws.filter((w) => title.includes(w)).length;
    return { p, hits, titleHits, core: p.cc === "US" || p.cc === "GB" ? 1 : 0 };
  });
  // Best match first (job title breaks ties), then the US and UK, where most of the real contacts are.
  scored.sort((a, b) => b.hits - a.hits || b.titleHits - a.titleHits || b.core - a.core);
  return scored.filter((s) => s.hits >= Math.min(2, ws.length)).map((s) => s.p);
}

export function DemoSearch() {
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");

  const all = match(applied);
  const rows = all.slice(0, 6);
  const ctaHref = applied ? `/signup?q=${encodeURIComponent(applied.slice(0, 120))}` : "/signup";

  return (
    <div className="demo" id="demo" aria-labelledby="demo-t">
      <h2 className="sr-only" id="demo-t">
        Try a live search
      </h2>
      <form
        className="demo__bar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(q.trim());
        }}
      >
        <span className="input-wrap">
          <Icon name="search" />
          <input
            className="input"
            type="search"
            placeholder="e.g. Marketing managers in London"
            aria-label="Describe who you want to reach"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setApplied(e.target.value.trim());
            }}
          />
        </span>
        <button className="btn btn--primary btn--lg" type="submit">
          Search
        </button>
      </form>

      <div className="demo__tags" aria-label="Example searches">
        {TAGS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setQ(t);
              setApplied(t);
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="demo__meta">
        <span id="demo-count" aria-live="polite">
          {all.length ? (
            <>
              <b>{n(all.length)}</b> matching contacts in the sample data · showing {rows.length}
            </>
          ) : (
            <b>No matches in the sample data</b>
          )}
        </span>
        {all.length > 0 && (
          <span className="muted">Emails and phones are hidden until you unlock them</span>
        )}
      </div>

      {all.length > 0 ? (
        <div className="table-wrap">
          <table className="table" aria-describedby="demo-count">
            <thead>
              <tr>
                <th>Name</th>
                <th className="hide-sm">Company</th>
                <th className="hide-sm">Location</th>
                <th>Email</th>
                <th className="hide-sm">Email status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="person">
                      <Avatar name={p.name} />
                      <div>
                        <b>{p.name}</b>
                        <span>{p.title}</span>
                      </div>
                    </div>
                  </td>
                  <td className="hide-sm">{p.company}</td>
                  <td className="hide-sm">
                    {p.city}, {p.cc}
                  </td>
                  <td>
                    <span className="masked">
                      {p.email.slice(0, 2)}•••••@{p.domain}
                    </span>
                  </td>
                  <td className="hide-sm">
                    <span className={`badge ${p.emailStatus === "verified" ? "badge--ok" : ""}`}>
                      {p.emailStatus === "verified" ? "Verified" : "Likely"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">
          <p>Try a job title and a city, such as &ldquo;CEOs in New York&rdquo;.</p>
        </div>
      )}

      <div className="demo__gate">
        <p>
          {all.length ? (
            <>
              <b>Like what you see?</b> Create a free account and these results open in your
              workspace with 100 credits to unlock them.
            </>
          ) : (
            <>
              <b>This is only a small sample.</b> Create a free account to run this search on the
              full database.
            </>
          )}
        </p>
        <Link className="btn btn--primary" href={ctaHref}>
          {all.length ? "Unlock these contacts free" : "Search with a free account"}
        </Link>
      </div>
    </div>
  );
}

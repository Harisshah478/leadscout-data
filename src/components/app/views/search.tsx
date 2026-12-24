"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useActions } from "@/components/app/actions";
import { Modal } from "@/components/overlays/modal";
import { Suggest, type SuggestItem } from "@/components/overlays/suggest";
import { useToast } from "@/components/overlays/toast";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { Input, Select, Switch } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { ago, n } from "@/lib/format";
import { blankFilters, facetCount, match, parseQuery, type Filters } from "@/lib/contacts";
import { data } from "@/lib/sample-data";
import type { Person } from "@/lib/types";
import { useWorkspace } from "@/stores/workspace";

type ArrayKey = "titles" | "seniority" | "dept" | "places" | "industries" | "sizes";
type FlagKey =
  "hasEmail" | "hasPhone" | "whatsapp" | "hideUnlocked" | "hiring" | "funded" | "changed";

interface SuggestGroup {
  key: ArrayKey;
  label: string;
  icon: string;
  type: "suggest";
  src: () => SuggestItem[];
  ph: string;
}
interface ChecksGroup {
  key: ArrayKey;
  label: string;
  icon: string;
  type: "checks";
  src: string[];
  fk: "seniority" | "dept" | "size";
}
interface FlagsGroup {
  key: string;
  label: string;
  icon: string;
  type: "flags";
  flags: [FlagKey, string][];
}
interface RangeGroup {
  key: string;
  label: string;
  icon: string;
  type: "range";
}
type Group = SuggestGroup | ChecksGroup | FlagsGroup | RangeGroup;

const GROUPS: Group[] = [
  {
    key: "titles",
    label: "Job title",
    icon: "user",
    type: "suggest",
    src: () => data.titles.map((t) => ({ label: t })),
    ph: "e.g. Marketing Manager",
  },
  {
    key: "seniority",
    label: "Seniority",
    icon: "star",
    type: "checks",
    src: data.seniorities,
    fk: "seniority",
  },
  { key: "dept", label: "Department", icon: "users", type: "checks", src: data.depts, fk: "dept" },
  {
    key: "places",
    label: "Location",
    icon: "globe",
    type: "suggest",
    src: () => {
      const seen = new Set<string>();
      data.places.forEach(([city, country]) => {
        seen.add(city);
        seen.add(country);
      });
      return [...seen].map((k) => ({ label: k, count: facetCount("places", k) }));
    },
    ph: "City or country",
  },
  {
    key: "industries",
    label: "Industry",
    icon: "building",
    type: "suggest",
    src: () => data.industries.map((i) => ({ label: i, count: facetCount("industry", i) })),
    ph: "e.g. Textiles",
  },
  {
    key: "sizes",
    label: "Company size",
    icon: "chart",
    type: "checks",
    src: data.sizes,
    fk: "size",
  },
  {
    key: "contact",
    label: "Contact data",
    icon: "mail",
    type: "flags",
    flags: [
      ["hasEmail", "Verified email"],
      ["hasPhone", "Has phone"],
      ["whatsapp", "On WhatsApp"],
      ["hideUnlocked", "Hide already unlocked"],
    ],
  },
  { key: "fresh", label: "Freshness", icon: "clock", type: "range" },
  {
    key: "signals",
    label: "Buying signals",
    icon: "bolt",
    type: "flags",
    flags: [
      ["hiring", "Company is hiring"],
      ["funded", "Recently funded"],
      ["changed", "Changed job recently"],
    ],
  },
];

const CHIP_FLAGS: [FlagKey, string][] = [
  ["hasEmail", "Verified email"],
  ["hasPhone", "Has phone"],
  ["whatsapp", "WhatsApp"],
  ["hiring", "Hiring"],
  ["funded", "Funded"],
  ["changed", "Job change"],
  ["hideUnlocked", "Hide unlocked"],
];

const ARRAY_KEYS: ArrayKey[] = ["titles", "seniority", "dept", "places", "industries", "sizes"];

const SORTS: [value: string, label: string][] = [
  ["fit", "Best fit"],
  ["fresh", "Most recently verified"],
  ["conf", "Highest confidence"],
  ["name", "Name A–Z"],
];

const initial = (q: string): Filters => {
  const f = blankFilters();
  if (q) {
    f.q = q;
    parseQuery(q, f);
  }
  return f;
};

function subscribeQuery(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

function getQuery() {
  return new URLSearchParams(window.location.search).get("q");
}

export function SearchView() {
  const qParam = useSyncExternalStore(subscribeQuery, getQuery, () => null);
  return <SearchInner key={qParam ?? ""} initialQ={qParam ?? ""} />;
}

function SearchInner({ initialQ }: { initialQ: string }) {
  const toast = useToast();
  const { unlock, addToList, exportRows, openPerson, done } = useActions();
  const unlocked = useWorkspace((s) => s.unlocked);
  const saved = useWorkspace((s) => s.saved);

  const [f, setF] = useState<Filters>(() => initial(initialQ));
  const [openG, setOpenG] = useState<Record<string, boolean>>({
    titles: true,
    places: true,
    seniority: true,
  });
  const [term, setTerm] = useState(initialQ);
  const [sort, setSort] = useState("fit");
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState(initialQ || "My search");
  const [saveAlerts, setSaveAlerts] = useState(true);

  const fired = useRef(false);
  useEffect(() => {
    if (initialQ && !fired.current) {
      fired.current = true;
      done("search");
    }
  }, [initialQ, done]);

  function patch(p: Partial<Filters>) {
    setF((prev) => ({ ...prev, ...p }));
  }

  const list = useMemo(() => {
    const t = f.q.trim().toLowerCase();
    const named =
      !!t && data.people.some((p) => `${p.name} ${p.company}`.toLowerCase().includes(t));
    const out = data.people.filter(
      (p) =>
        match(p, f, unlocked) &&
        (!named || `${p.name} ${p.company} ${p.title}`.toLowerCase().includes(t)),
    );
    out.sort((a, b) =>
      sort === "fresh"
        ? a.verifiedDays - b.verifiedDays
        : sort === "conf"
          ? b.confidence - a.confidence
          : sort === "name"
            ? a.name.localeCompare(b.name)
            : b.confidence - b.verifiedDays / 3 - (a.confidence - a.verifiedDays / 3),
    );
    return out;
  }, [f, sort, unlocked]);

  const unlockedCount = list.length - list.filter((p) => !unlocked[p.id]).length;

  const chips: { label: string; remove: () => void }[] = [];
  for (const k of ARRAY_KEYS) {
    for (const v of f[k]) {
      chips.push({
        label: v,
        remove: () => patch({ [k]: f[k].filter((x) => x !== v) } as Partial<Filters>),
      });
    }
  }
  for (const [k, label] of CHIP_FLAGS) {
    if (f[k]) chips.push({ label, remove: () => patch({ [k]: false } as Partial<Filters>) });
  }
  if (f.verified < 90) {
    chips.push({
      label: `Verified ≤ ${f.verified} days`,
      remove: () => patch({ verified: 90 }),
    });
  }

  const selIds = Object.keys(sel);
  const need = selIds.filter((id) => !unlocked[id]).length;

  const cols: Col<Person>[] = [
    {
      key: "name",
      label: "Name",
      render: (p) => (
        <div className="person">
          <Avatar name={p.name} />
          <div style={{ minWidth: 0 }}>
            <b className="ellipsis">
              {p.name}
              {p.changedJob && (
                <span className="badge badge--info" style={{ height: 18 }}>
                  New role
                </span>
              )}
            </b>
            <span className="ellipsis">{p.title}</span>
          </div>
        </div>
      ),
    },
    {
      key: "company",
      label: "Company",
      cls: "hide-sm",
      render: (p) => (
        <>
          <b style={{ fontWeight: 550 }}>{p.company}</b>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {p.industry}
          </div>
        </>
      ),
    },
    {
      key: "city",
      label: "Location",
      cls: "hide-sm hide-md",
      render: (p) => `${p.city}, ${p.cc}`,
    },
    {
      key: "email",
      label: "Contact",
      sortable: false,
      render: (p) =>
        unlocked[p.id] ? (
          <>
            <div className="mono" style={{ fontSize: 12.5 }}>
              {p.email}
            </div>
            <div className="row" style={{ gap: 4, marginTop: 2 }}>
              <StatusBadge status={p.emailStatus} />
              {p.hasWhatsApp && <span className="badge badge--ok">WA</span>}
            </div>
          </>
        ) : (
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => unlock([p.id])}
          >
            <Icon name="eye" size="sm" />
            Unlock · 1 credit
          </button>
        ),
    },
    {
      key: "verifiedDays",
      label: "Verified",
      cls: "hide-sm",
      render: (p) => (
        <span
          className="verified"
          style={{ color: p.verifiedDays > 60 ? "var(--warn)" : "var(--ok)" }}
        >
          <Icon name="check" size="sm" />
          {ago(p.verifiedDays)}
        </span>
      ),
    },
    {
      key: "confidence",
      label: "Score",
      cls: "c-num hide-sm hide-md",
      render: (p) => (
        <span className="tip" data-tip="Confidence from recency, source agreement and checks">
          {p.confidence}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Find people"
        desc="Preview is free. You only spend credits to unlock contact details."
        actions={
          <>
            <button
              className="btn btn--secondary only-narrow"
              type="button"
              onClick={() => setFiltersOpen(true)}
            >
              <Icon name="filter" />
              Filters <span className="badge">{chips.length || ""}</span>
            </button>
            <button className="btn btn--secondary" type="button" onClick={() => setSaveOpen(true)}>
              <Icon name="bookmark" />
              Save search
            </button>
          </>
        }
      />

      <div className="finder">
        <aside
          className={filtersOpen ? "card filters is-open" : "card filters"}
          aria-label="Filters"
        >
          <div className="card__hd">
            <h2 className="grow">Filters</h2>
            <button
              className="btn btn--ghost btn--sm"
              type="button"
              onClick={() => {
                const old = f;
                setF(blankFilters());
                setTerm("");
                toast("Filters cleared", {
                  undo: () => setF(old),
                });
              }}
            >
              Clear all
            </button>
            <button
              className="btn btn--ghost btn--icon btn--sm only-narrow"
              type="button"
              aria-label="Close filters"
              onClick={() => setFiltersOpen(false)}
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="filters__bd">
            {GROUPS.map((g) => {
              const active =
                g.type === "flags"
                  ? g.flags.filter(([k]) => f[k]).length
                  : g.type === "range"
                    ? f.verified < 90
                      ? 1
                      : 0
                    : f[g.key].length;
              const open = !!openG[g.key];
              let inner: React.ReactNode = null;
              if (g.type === "suggest") {
                inner = (
                  <>
                    <Suggest
                      small
                      source={g.src}
                      label={`Add ${g.label}`}
                      placeholder={g.ph}
                      onPick={(item) => {
                        if (!f[g.key].includes(item.label)) {
                          patch({ [g.key]: [...f[g.key], item.label] } as Partial<Filters>);
                        }
                      }}
                    />
                    <div className="chips">
                      {f[g.key].map((v) => (
                        <span key={v} className="chip">
                          {v}
                          <button
                            type="button"
                            aria-label={`Remove ${v}`}
                            onClick={() =>
                              patch({
                                [g.key]: f[g.key].filter((x) => x !== v),
                              } as Partial<Filters>)
                            }
                          >
                            <Icon name="x" size="sm" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </>
                );
              } else if (g.type === "checks") {
                inner = g.src.map((v) => (
                  <label className="check" key={v}>
                    <input
                      type="checkbox"
                      checked={f[g.key].includes(v)}
                      onChange={(e) =>
                        patch({
                          [g.key]: e.target.checked
                            ? [...f[g.key], v]
                            : f[g.key].filter((x) => x !== v),
                        } as Partial<Filters>)
                      }
                    />{" "}
                    <span className="grow">{v}</span>
                    <span className="muted num" style={{ fontSize: 12 }}>
                      {facetCount(g.fk, v)}
                    </span>
                  </label>
                ));
              } else if (g.type === "flags") {
                inner = g.flags.map(([k, label]) => (
                  <Switch
                    key={k}
                    checked={!!f[k]}
                    onChange={(next) => patch({ [k]: next } as Partial<Filters>)}
                    label={label}
                  />
                ));
              } else {
                inner = (
                  <>
                    <label className="label" htmlFor="fr">
                      Verified within <b className="mono">{f.verified}</b> days
                    </label>
                    <input
                      type="range"
                      id="fr"
                      min={7}
                      max={90}
                      step={1}
                      value={f.verified}
                      style={{ accentColor: "var(--brand)" }}
                      onChange={(e) => patch({ verified: Number(e.target.value) })}
                    />
                  </>
                );
              }
              return (
                <div className="fgroup" key={g.key}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenG((s) => ({ ...s, [g.key]: !s[g.key] }))}
                  >
                    <Icon name={g.icon} size="sm" />
                    {g.label}
                    {active ? (
                      <span className="badge badge--brand">{active}</span>
                    ) : (
                      <span className="grow" />
                    )}
                    <Icon name="chev" size="sm" className="chev" />
                  </button>
                  <div hidden={!open}>{inner}</div>
                </div>
              );
            })}
          </div>
        </aside>

        <section className="card" aria-label="Results">
          <div style={{ padding: "14px 14px 0" }}>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const v = term.trim();
                const next = blankFilters();
                next.q = v;
                if (v) parseQuery(v, next);
                setF(next);
                done("search");
              }}
            >
              <div className="input-wrap">
                <Icon name="search" />
                <Input
                  id="sqi"
                  placeholder="Search by name, title, company or describe your buyer…"
                  aria-label="Search"
                  data-primary-search
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    patch({ q: e.target.value });
                  }}
                />
                <span className="kbd">/</span>
              </div>
            </form>
            <div className="chips" style={{ marginTop: 10 }}>
              {chips.map((c) => (
                <span key={c.label} className="chip">
                  {c.label}
                  <button type="button" aria-label={`Remove ${c.label}`} onClick={c.remove}>
                    <Icon name="x" size="sm" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="results__bar">
            <b aria-live="polite">{n(list.length)} people</b>
            <span className="muted">· {n(unlockedCount)} already unlocked</span>
            <span className="grow" />
            <Select
              aria-label="Sort results"
              className="input--sm"
              style={{ width: "auto" }}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <DataTable
              rows={list}
              cols={cols}
              select
              per={25}
              selected={sel}
              onSelectedChange={setSel}
              onRow={openPerson}
              empty={
                <EmptyState
                  icon="search"
                  title="No one matches all these filters"
                  desc="Remove a filter or widen the freshness window. Or ask us to build this list for you."
                  action={
                    <Link className="btn btn--secondary" href="/app/requests">
                      Request a custom list
                    </Link>
                  }
                />
              }
            />
          </div>
        </section>
      </div>

      {selIds.length > 0 && (
        <div className="bulkbar" role="region" aria-label="Bulk actions">
          <b>{selIds.length} selected</b>
          <span className="cost">{need ? `${need} credits to unlock` : "all unlocked"}</span>
          <button
            className="btn btn--primary btn--sm"
            type="button"
            disabled={!need}
            onClick={() => unlock(selIds)}
          >
            Unlock
          </button>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            onClick={() => addToList(selIds)}
          >
            Save to list
          </button>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            onClick={() => exportRows("Search export", selIds)}
          >
            Export
          </button>
          <button
            className="btn btn--ghost btn--icon btn--sm"
            type="button"
            aria-label="Clear selection"
            onClick={() => setSel({})}
          >
            <Icon name="x" />
          </button>
        </div>
      )}

      <Modal
        open={saveOpen}
        onOpenChange={setSaveOpen}
        title="Save this search"
        ok="Save search"
        onOk={() => {
          useWorkspace.setState({
            saved: [
              {
                id: "s" + Date.now(),
                name: saveName.trim() || "My search",
                q: f.q,
                alerts: saveAlerts,
                newCount: 0,
              },
              ...saved,
            ],
          });
          setSaveOpen(false);
          toast("Search saved");
        }}
      >
        <div className="stack">
          <div className="field">
            <label htmlFor="ssn">Name</label>
            <Input
              id="ssn"
              maxLength={80}
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
            />
          </div>
          <div style={{ marginTop: 14 }}>
            <Switch
              checked={saveAlerts}
              onChange={setSaveAlerts}
              label="Email me weekly when new people match"
            />
          </div>
        </div>
      </Modal>
    </>
  );
}

"use client";

import { useMemo, useState, type ReactNode } from "react";
import { n } from "@/lib/format";
import { EmptyState } from "./page";

export interface Col<R> {
  key?: string;
  label: string;
  cls?: string;
  sortable?: false;
  /** Fallback sort accessor when the value is not a direct property. */
  sortVal?: (row: R) => string | number;
  render: (row: R) => ReactNode;
}

interface TableProps<R> {
  rows: R[];
  cols: Col<R>[];
  /** Rows per page. */
  per?: number;
  initialSort?: string;
  initialDir?: 1 | -1;
  select?: boolean;
  compact?: boolean;
  onRow?: (id: string) => void;
  empty?: ReactNode;
  alwaysPager?: boolean;
  /** Extra class on the `<table>` (e.g. `table--auto` is already applied). */
  className?: string;
  /** Controlled selection — the search screen owns the bulk-action bar. */
  selected?: Record<string, boolean>;
  onSelectedChange?: (sel: Record<string, boolean>) => void;
}

/**
 * `LS.table()` — sortable, selectable, paginated table.
 * Markup matches the prototype exactly, including `c-first`, `data-label`
 * (used by the responsive card layout) and the pager wording.
 */
export function DataTable<R extends { id: string }>({
  rows,
  cols,
  per = 25,
  initialSort,
  initialDir = 1,
  select = false,
  compact = false,
  onRow,
  empty,
  alwaysPager = false,
  className = "",
  selected,
  onSelectedChange,
}: TableProps<R>) {
  const [sort, setSort] = useState<string | null>(initialSort ?? null);
  const [dir, setDir] = useState<1 | -1>(initialDir);
  const [page, setPage] = useState(0);
  const [ownSel, setOwnSel] = useState<Record<string, boolean>>({});
  const sel = selected ?? ownSel;

  function commitSel(next: Record<string, boolean>) {
    if (selected === undefined) setOwnSel(next);
    onSelectedChange?.(next);
  }

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = cols.find((c) => c.key === sort);
    if (!col) return rows;
    return [...rows].sort((a, b) => {
      const x = (col.sortVal ? col.sortVal(a) : (a as Record<string, unknown>)[sort]) as
        string | number;
      const y = (col.sortVal ? col.sortVal(b) : (b as Record<string, unknown>)[sort]) as
        string | number;
      return (x > y ? 1 : x < y ? -1 : 0) * dir;
    });
  }, [rows, cols, sort, dir]);

  const pages = Math.max(1, Math.ceil(sorted.length / per));
  const current = Math.min(page, pages - 1);
  const view = sorted.slice(current * per, current * per + per);
  const allSel = !!select && view.length > 0 && view.every((r) => sel[r.id]);

  function toggleAll(on: boolean) {
    const next = { ...sel };
    for (const r of view) {
      if (on) next[r.id] = true;
      else delete next[r.id];
    }
    commitSel(next);
  }

  function toggleOne(id: string, on: boolean) {
    const next = { ...sel };
    if (on) next[id] = true;
    else delete next[id];
    commitSel(next);
  }

  const showPager = sorted.length > per || alwaysPager;

  return (
    <>
      <div className="table-wrap">
        <table
          className={["table", "table--auto", compact && "table--compact", className]
            .filter(Boolean)
            .join(" ")}
        >
          <thead>
            <tr>
              {select && (
                <th className="c-check">
                  <input
                    type="checkbox"
                    className="check"
                    aria-label="Select all on this page"
                    checked={allSel}
                    onChange={(e) => toggleAll(e.target.checked)}
                  />
                </th>
              )}
              {cols.map((c) => {
                const on = sort === c.key;
                return (
                  <th
                    key={c.key ?? c.label}
                    className={c.cls}
                    aria-sort={on ? (dir > 0 ? "ascending" : "descending") : undefined}
                  >
                    {c.sortable === false || !c.key ? (
                      c.label
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDir(sort === c.key ? (-dir as 1 | -1) : 1);
                          setSort(c.key!);
                          setPage(0);
                        }}
                      >
                        {c.label}
                        {on ? (dir > 0 ? " ↑" : " ↓") : ""}
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {view.length ? (
              view.map((r) => (
                <tr
                  key={r.id}
                  data-id={r.id}
                  className={sel[r.id] ? "is-sel" : undefined}
                  style={onRow ? { cursor: "pointer" } : undefined}
                  onClick={(e) => {
                    if (!onRow) return;
                    const t = e.target as HTMLElement;
                    if (t.closest("button,a,input,select,label")) return;
                    onRow(r.id);
                  }}
                >
                  {select && (
                    <td className="c-check">
                      <input
                        type="checkbox"
                        aria-label={`Select ${(r as { name?: string }).name ?? r.id}`}
                        checked={!!sel[r.id]}
                        onChange={(e) => toggleOne(r.id, e.target.checked)}
                      />
                    </td>
                  )}
                  {cols.map((c, ci) => (
                    <td
                      key={c.key ?? c.label}
                      className={[c.cls, ci === 0 && "c-first"].filter(Boolean).join(" ")}
                      data-label={c.label}
                    >
                      {c.render(r)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={cols.length + (select ? 1 : 0)}>
                  {empty ?? (
                    <EmptyState
                      icon="search"
                      title="Nothing here yet"
                      desc="Try changing your filters."
                    />
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {showPager && (
        <div className="pager">
          <span className="grow">
            {n(current * per + 1)}–{n(Math.min(sorted.length, current * per + per))} of{" "}
            {n(sorted.length)}
          </span>
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            disabled={!current}
            onClick={() => {
              setPage(current - 1);
              document
                .querySelector(".table-wrap")
                ?.scrollIntoView({ block: "start", behavior: "smooth" });
            }}
          >
            Previous
          </button>
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            disabled={current >= pages - 1}
            onClick={() => {
              setPage(current + 1);
              document
                .querySelector(".table-wrap")
                ?.scrollIntoView({ block: "start", behavior: "smooth" });
            }}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}

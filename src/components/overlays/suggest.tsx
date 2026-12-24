"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { n } from "@/lib/format";

export interface SuggestItem {
  label: string;
  count?: number;
}

interface SuggestProps {
  source: SuggestItem[] | (() => SuggestItem[]);
  onPick: (item: SuggestItem) => void;
  label: string;
  placeholder?: string;
  /** `input--sm` for the filter panel, default size elsewhere. */
  small?: boolean;
}

/** `LS.suggest()` — substring listbox with `<mark>` highlighting, max 8 rows. */
export function Suggest({ source, onPick, label, placeholder, small }: SuggestProps) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(-1);

  const items = useMemo(() => {
    const all = typeof source === "function" ? source() : source;
    const needle = q.trim().toLowerCase();
    return all.filter((s) => !needle || s.label.toLowerCase().includes(needle)).slice(0, 8);
  }, [q, source]);

  const show = open && items.length > 0;

  function choose(i: number) {
    const item = items[i];
    if (!item) return;
    onPick(item);
    setQ("");
    setSel(-1);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(items.length - 1, s + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === "Enter") {
      if (show && sel > -1) {
        e.preventDefault();
        choose(sel);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setSel(-1);
    }
  }

  return (
    <span
      className="input-wrap"
      style={{ display: "block", position: "relative" }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <input
        className={small ? "input input--sm" : "input"}
        value={q}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-autocomplete="list"
        aria-controls={`${label}-list`}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setSel(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div
        className="suggest"
        id={`${label}-list`}
        role="listbox"
        aria-label={label}
        hidden={!show}
      >
        {items.map((s, i) => (
          <button
            key={s.label}
            type="button"
            role="option"
            aria-selected={i === sel}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(i)}
          >
            <span>{highlight(s.label, q.trim())}</span>
            {s.count != null && <span className="muted num">{n(s.count)}</span>}
          </button>
        ))}
      </div>
    </span>
  );
}

/** Wrap the first case-insensitive match in `<mark>`, exactly like the prototype. */
function highlight(label: string, needle: string) {
  if (!needle) return label;
  const at = label.toLowerCase().indexOf(needle.toLowerCase());
  if (at < 0) return label;
  return (
    <>
      {label.slice(0, at)}
      <mark>{label.slice(at, at + needle.length)}</mark>
      {label.slice(at + needle.length)}
    </>
  );
}

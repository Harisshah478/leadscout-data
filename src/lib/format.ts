/** Number, money and date formatting. Ported 1:1 from js/core.js (`LS.n`, `LS.rs`, `LS.usd`, `LS.ago`, `LS.date`). */

export function n(x: number): string {
  return Math.round(x).toLocaleString("en-US");
}

/** Pakistani rupees, e.g. `Rs 14,900`. */
export function rs(x: number): string {
  return "Rs " + Math.round(x).toLocaleString("en-US");
}

/** US dollars. Sub-cent values keep 4 decimals so a unit price never shows as `$0.00`. */
export function usd(x: number): string {
  if (x > 0 && x < 0.1) return "$" + x.toFixed(4);
  return (
    "$" +
    (Math.round(x * 100) / 100).toLocaleString("en-US", {
      minimumFractionDigits: x < 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

/** Relative age of a record in whole days. */
export function ago(days: number): string {
  if (days < 1) return "today";
  if (days < 2) return "yesterday";
  if (days < 30) return Math.round(days) + " days ago";
  const m = Math.round(days / 30);
  return m + (m === 1 ? " month ago" : " months ago");
}

/** `12 Dec 2026` */
export function date(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** `14 Dec, 09:41` — used by activity feeds and audit logs. */
export function dateTime(ts: number): string {
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  ms: number,
): (...args: A) => void {
  let t: ReturnType<typeof setTimeout>;
  return (...args: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

const COLORS = [
  "#0a6cdf",
  "#7c3aed",
  "#0f9d58",
  "#d97706",
  "#db2777",
  "#0891b2",
  "#4f46e5",
  "#b45309",
  "#059669",
  "#dc2626",
];

/** Stable brand colour for an arbitrary string (avatars, org marks). */
export function color(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function initials(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * CSV export helpers.
 * The quoting function is CSV-injection safe: a value starting with = + - @ is prefixed
 * with a single quote so spreadsheet apps never evaluate it (port of js/app.js `download`).
 */

import type { Person } from "./types";

export const CSV_COLUMNS = [
  "Name",
  "Title",
  "Company",
  "Domain",
  "Industry",
  "City",
  "Country",
  "Email",
  "Phone",
  "Email status",
  "Last verified (days)",
  "Source",
] as const;

/** Quote one CSV field, neutralising formula injection. */
export function quote(value: unknown): string {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return '"' + v.replace(/"/g, '""') + '"';
}

/**
 * Build the CSV body for a set of people.
 * Locked contacts are exported without email and phone.
 */
export function buildCsv(people: Person[], unlocked: Record<string, number>): string {
  const lines = [CSV_COLUMNS.map(quote).join(",")];
  for (const p of people) {
    const u = unlocked[p.id];
    lines.push(
      [
        p.name,
        p.title,
        p.company,
        p.domain,
        p.industry,
        p.city,
        p.country,
        u ? p.email : "",
        u && p.hasPhone ? p.phone : "",
        p.emailStatus,
        p.verifiedDays,
        p.source,
      ]
        .map(quote)
        .join(","),
    );
  }
  // BOM so Excel reads UTF-8 correctly; CRLF for RFC 4180.
  return "\ufeff" + lines.join("\r\n");
}

/** `My Report (v2)!.csv` → `my-report-v2.csv` */
export function csvFilename(name: string): string {
  return (
    name
      .replace(/[^\w -]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() + ".csv"
  );
}

/** Trigger a browser download of `content` as `filename`. */
export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

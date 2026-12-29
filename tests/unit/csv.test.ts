import { describe, expect, it } from "vitest";
import { buildCsv, csvFilename, enrichInputs, parseCsv, quote } from "@/lib/csv";
import { data } from "@/lib/sample-data";

describe("csv import", () => {
  it("parses quotes, commas, line breaks and a BOM", () => {
    expect(parseCsv('\ufeffName,Note\r\n"Khan, Ali","said ""hi""\nbye"\r\n\r\nSara,\n')).toEqual([
      ["Name", "Note"],
      ["Khan, Ali", 'said "hi"\nbye'],
      ["Sara", ""],
    ]);
  });
  it("builds match keys and skips rows that cannot match", () => {
    const rows = [
      ["Ali", "Khan", "https://www.Acme.com/about"],
      ["Sara", "", ""],
    ];
    expect(enrichInputs(rows, ["First name", "Last name", "Domain"])).toEqual([
      { i: 0, email: "", name: "Ali Khan", domain: "acme.com", company: "" },
    ]);
  });
});

describe("csv export", () => {
  it("neutralises formula injection", () => {
    // Every field is double-quoted; dangerous values get a leading apostrophe inside.
    expect(quote("=1+1")).toBe('"\'=1+1"');
    expect(quote("+cmd")).toBe('"\'+cmd"');
    expect(quote("-2")).toBe('"\'-2"');
    expect(quote("@SUM(A1)")).toBe('"\'@SUM(A1)"');
    expect(quote('say "hi"')).toBe('"say ""hi"""');
    expect(quote(null)).toBe('""');
  });

  it("never starts a cell with a formula character", () => {
    const dangerous = ["=HYPERLINK(...)", "+1", "-1", "@cmd", "normal"];
    for (const v of dangerous) expect(quote(v)).not.toMatch(/^"[/=+@-]/);
  });

  it("hides contact details on locked records only", () => {
    const [a, b] = data.people;
    const csv = buildCsv([a, b], { [a.id]: Date.now() });
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain(a.email);
    expect(lines[2]).not.toContain(b.email);
    expect(lines[2]).not.toContain(b.phone);
  });

  it("writes a header row matching the column list", () => {
    const csv = buildCsv([], {});
    expect(csv.startsWith("\ufeff")).toBe(true);
    expect(csv).toContain('"Name","Title","Company"');
  });

  it("sanitises download filenames", () => {
    expect(csvFilename("Q1 / Raw list (final)!")).toBe("q1-raw-list-final.csv");
    expect(csvFilename("My Report")).toBe("my-report.csv");
  });
});

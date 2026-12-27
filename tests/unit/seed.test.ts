import { describe, expect, it } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  TABLE_COLUMNS,
  dataFiles,
  detectTable,
  loadEnvFile,
  normaliseHeader,
  normaliseRow,
  parseCsv,
  parseCsvStream,
  parseValue,
  readRecords,
  rowId,
} from "../../scripts/seed-supabase.mjs";

async function collect(stream: AsyncGenerator<Record<string, string>[]>) {
  const rows: Record<string, string>[] = [];
  for await (const batch of stream) rows.push(...batch);
  return rows;
}

describe("supabase seed helpers", () => {
  it("parses RFC 4180 CSV with BOM, quotes, commas and embedded newlines", () => {
    const rows = parseCsv(
      '\uFEFF"Full Name","Work Email","Notes"\r\n"Acme, Inc","a@acme.com","line 1\nline 2"\r\n',
    );
    expect(rows).toEqual([
      { "Full Name": "Acme, Inc", "Work Email": "a@acme.com", Notes: "line 1\nline 2" },
    ]);
  });

  it("streams CSV across arbitrary chunk boundaries matching the in-memory parser", async () => {
    const csv =
      'name,email,note\r\n"Acme, Inc",a@acme.com,"line 1\nline ""2"""\r\nb, b@acme.com ,plain\r\n';
    const expected = parseCsv(csv);
    const chunks = csv.match(/[\s\S]{1,3}/g) ?? [];
    const encoded = chunks.map((c) => new TextEncoder().encode(c));
    const rows = await collect(
      parseCsvStream(
        (async function* () {
          yield* encoded;
        })(),
        { batchSize: 1 },
      ),
    );
    expect(rows).toEqual(expected);
  });

  it("skips offset rows before applying the batch limit", async () => {
    const csv = "id,name\na,one\nb,two\nc,three\n";
    const rows = await collect(
      parseCsvStream(
        (async function* () {
          yield csv;
        })(),
        { offset: 1, limit: 1 },
      ),
    );
    expect(rows).toEqual([{ id: "b", name: "two" }]);
  });

  it("limits streamed rows and maps the real companies and contacts exports", async () => {
    const csv =
      "company_id,company_name,domain,website,linkedin_url,industry,sub_industry,employee_range,revenue_range,founded_year,technologies,is_hiring,funding_stage,country,country_code,source\n" +
      "C0000001,Clarip Inc,clarip.com,https://clarip.com,http://www.linkedin.com/company/clarip,Software & SaaS,information technology & services,11-50,$1M-10M,N/A,Fastly CDN|Gmail,N/A,N/A,United States,US,Partner data (licensed)\n" +
      "C0000002,Acme,acme.com,https://acme.com,N/A,Retail,N/A,51-200,$10M-50M,2010,Shopify|Stripe,TRUE,Series A,United Kingdom,GB,Partner data (licensed)\n";
    const rows = await collect(
      parseCsvStream(
        (async function* () {
          yield csv;
        })(),
        { limit: 1 },
      ),
    );
    expect(rows).toHaveLength(1);

    const company = normaliseRow("companies", rows[0]);
    expect(company.id).toBe("C0000001");
    expect(company.name).toBe("Clarip Inc");
    expect(company.domain).toBe("clarip.com");
    expect(company.size).toBe("11-50");
    expect(company.revenue).toBe("$1M-10M");
    expect(company.tech).toEqual(["Fastly CDN", "Gmail"]);
    expect(company.hiring).toBe(false);
    expect(company.cc).toBe("US");
    expect(company.founded).toBeUndefined();
    expect(company.extra.website).toBe("https://clarip.com");
    expect(company.extra.sub_industry).toBe("information technology & services");
    expect(company.extra.source).toBe("Partner data (licensed)");

    const contact = normaliseRow("people", {
      contact_id: "P0000001",
      company_id: "C1240786",
      first_name: "Erin",
      last_name: "Przybyl",
      full_name: "Erin Przybyl",
      job_title: "People Operations & Talent Acquisition Manager",
      seniority: "Manager",
      department: "Human Resources",
      email: "erin.przybyl@wonderlic.com",
      email_status: "catch_all",
      direct_phone: "N/A",
      mobile_phone: "+1 555 0100",
      whatsapp_number: "+1 555 0100",
      linkedin_url: "http://www.linkedin.com/in/erinprzybyl",
      city: "Vernon Hills",
      country: "United States",
      country_code: "US",
      confidence_score: "N/A",
      source: "Partner data (licensed)",
      job_changed_at: "N/A",
      do_not_contact: "FALSE",
    });
    expect(contact.id).toBe("P0000001");
    expect(contact.company_id).toBe("C1240786");
    expect(contact.first).toBe("Erin");
    expect(contact.name).toBe("Erin Przybyl");
    expect(contact.title).toBe("People Operations & Talent Acquisition Manager");
    expect(contact.dept).toBe("Human Resources");
    expect(contact.email_status).toBe("catch_all");
    expect(contact.phone).toBe("+1 555 0100");
    expect(contact.has_phone).toBe(true);
    expect(contact.has_whatsapp).toBe(true);
    expect(contact.confidence).toBe(0);
    expect(contact.verified_days).toBe(0);
    expect(contact.changed_job).toBe(false);
    expect(contact.extra.last_name).toBe("Przybyl");
    expect(contact.extra.do_not_contact).toBe(false);
    expect(contact.extra.whatsapp_number).toBe("+1 555 0100");
  });

  it("maps common export headers to canonical columns", () => {
    expect(normaliseHeader("Work Email Address")).toBe("email");
    expect(normaliseHeader("Job Title")).toBe("title");
    expect(normaliseHeader("Phone Number")).toBe("phone");
    expect(normaliseHeader("Company Name")).toBe("company");
    expect(normaliseHeader("LinkedIn URL")).toBe("linkedin");
    expect(normaliseHeader("Industry")).toBe("industry");
  });

  it("detects the destination table from file and folder names", () => {
    expect(detectTable("data/people.csv")).toBe("people");
    expect(detectTable("data/contacts/linkedin_export.csv")).toBe("people");
    expect(detectTable("data/companies/2026-Q4.csv")).toBe("companies");
    expect(detectTable("data/orders.csv")).toBe("orders");
    expect(detectTable("data/random.txt", "tickets")).toBe("tickets");
    expect(detectTable("data/random.csv")).toBeNull();
  });

  it("coerces booleans, numbers and list columns", () => {
    expect(parseValue("has_phone", "Yes")).toBe(true);
    expect(parseValue("hiring", "no")).toBe(false);
    expect(parseValue("confidence", "94")).toBe(94);
    expect(parseValue("amount", "Rs 4,900")).toBe(4900);
    expect(parseValue("tech", "React; Next.js | Postgres")).toEqual([
      "React",
      "Next.js",
      "Postgres",
    ]);
    expect(parseValue("email", "  ")).toBeNull();
  });

  it("normalises rows, keeps unmapped columns in extra and generates stable ids", () => {
    const a = normaliseRow("people", {
      "Work Email": "jane@acme.com",
      "Full Name": "Jane Doe",
      "Job Title": "Head of Growth",
      "Lead Score": 91,
      hiring: "yes",
    });
    const b = normaliseRow("people", {
      email: "jane@acme.com",
      name: "Jane Doe",
      title: "Head of Growth",
      "Lead Score": 91,
      hiring: "yes",
    });
    expect(a.id).toBe(b.id);
    expect(a.id).toMatch(/^peo_/);
    expect(a.email).toBe("jane@acme.com");
    expect(a.extra).toEqual({ "Lead Score": 91, hiring: true });
    expect(
      Object.keys(a).every((k) => k === "id" || k === "extra" || TABLE_COLUMNS.people.includes(k)),
    ).toBe(true);
    expect(rowId("companies", { domain: "Acme.com" })).toBe(
      rowId("companies", { domain: "acme.com" }),
    );
  });

  it("reads JSON arrays, wrapped JSON and NDJSON exports", () => {
    const dir = mkdtempSync(join(tmpdir(), "leadscout-seed-"));
    const arrayFile = join(dir, "companies.json");
    const wrappedFile = join(dir, "people.json");
    const ndjsonFile = join(dir, "orders.ndjson");
    writeFileSync(arrayFile, JSON.stringify([{ name: "Acme", domain: "acme.com" }]));
    writeFileSync(wrappedFile, JSON.stringify({ data: [{ email: "a@acme.com" }] }));
    writeFileSync(ndjsonFile, '{"id":"o1","amount":1200}\n{"id":"o2","amount":900}\n');
    writeFileSync(join(dir, "ignore.txt"), "not data");
    writeFileSync(join(dir, "archive.zip"), "zip placeholder");

    expect(readRecords(arrayFile)).toHaveLength(1);
    expect(readRecords(wrappedFile)).toHaveLength(1);
    expect(readRecords(ndjsonFile)).toHaveLength(2);
    expect(dataFiles(dir)).toHaveLength(4);
  });

  it("reads simple .env.local assignments", () => {
    const dir = mkdtempSync(join(tmpdir(), "leadscout-env-"));
    const envFile = join(dir, ".env.local");
    writeFileSync(
      envFile,
      'SUPABASE_URL="https://demo.supabase.co"\nSUPABASE_SERVICE_ROLE_KEY=secret\n# comment\n',
    );
    expect(loadEnvFile(envFile)).toEqual({
      SUPABASE_URL: "https://demo.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "secret",
    });
  });
});

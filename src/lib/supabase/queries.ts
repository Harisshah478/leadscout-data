import { blankFilters, extractQueryFacets, type Filters } from "@/lib/filters";
import type { EnrichInput } from "@/lib/csv";
import type { Company, Person } from "@/lib/types";
import { getSupabaseBrowserClient } from "./client";

export const PEOPLE_PAGE_LIMIT = 200;
export const COMPANIES_PAGE_LIMIT = 200;

type Row = Record<string, unknown>;

interface QueryResult {
  data: unknown;
  count?: number | null;
  error: unknown;
}

interface PeopleQuery extends PromiseLike<QueryResult> {
  or(filter: string): PeopleQuery;
  in(column: string, values: readonly string[]): PeopleQuery;
  eq(column: string, value: unknown): PeopleQuery;
  not(column: string, operator: string, value: unknown): PeopleQuery;
  lte(column: string, value: unknown): PeopleQuery;
}

interface CompanyQuery extends PromiseLike<QueryResult> {
  or(filter: string): CompanyQuery;
  eq(column: string, value: unknown): CompanyQuery;
}

const COMPANY_COLS =
  "id,name,domain,industry,size,city,country,cc,revenue,founded,hiring,funding,verified_days";

const PERSON_COLS =
  "id,name,first,title,seniority,dept,company_id,city,country,cc,has_phone,has_whatsapp,email_status,confidence,verified_days,source,changed_job";

function personSelect(inner: boolean): string {
  const rel = inner ? "companies!inner" : "companies";
  return `${PERSON_COLS},company:${rel}(${COMPANY_COLS})`;
}

export function text(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function numberValue(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export function errorMessage(error: unknown): string {
  if (!error) return "";
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error) {
    return text((error as { message?: unknown }).message, "Request failed");
  }
  return "Request failed";
}

function isTimeout(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; message?: unknown };
  return e.code === "57014" || text(e.message).toLowerCase().includes("statement timeout");
}

function one(value: unknown): Row | null {
  if (!value) return null;
  if (Array.isArray(value)) return (value[0] as Row | undefined) ?? null;
  return typeof value === "object" ? (value as Row) : null;
}

export function mapCompany(row: Row): Company {
  const name = text(row.name);
  return {
    id: text(row.id),
    name: name || "Unknown company",
    domain: text(row.domain),
    industry: text(row.industry),
    size: text(row.size),
    city: text(row.city),
    country: text(row.country),
    cc: text(row.cc),
    revenue: text(row.revenue),
    founded: numberValue(row.founded),
    tech: Array.isArray(row.tech) ? row.tech.map((t) => text(t)).filter(Boolean) : [],
    hiring: Boolean(row.hiring),
    funding: text(row.funding) || null,
    verifiedDays: numberValue(row.verified_days),
  };
}

export function mapPerson(row: Row): Person {
  const co = one(row.company);
  const name = text(row.name);
  return {
    id: text(row.id),
    name: name || "Unknown contact",
    first: text(row.first) || name.split(" ")[0] || "",
    title: text(row.title),
    seniority: text(row.seniority),
    dept: text(row.dept),
    company: co ? text(co.name) : "",
    companyId: text(row.company_id),
    domain: co ? text(co.domain) : text(row.domain),
    industry: co ? text(co.industry) : text(row.industry),
    size: co ? text(co.size) : text(row.size),
    city: text(row.city),
    country: text(row.country),
    cc: text(row.cc),
    email: text(row.email),
    phone: text(row.phone),
    hasPhone: Boolean(row.has_phone),
    hasWhatsApp: Boolean(row.has_whatsapp),
    linkedin: text(row.linkedin),
    emailStatus: text(row.email_status, "likely"),
    confidence: numberValue(row.confidence),
    verifiedDays: numberValue(row.verified_days),
    source: text(row.source),
    changedJob: Boolean(row.changed_job),
  };
}

function safeTerm(value: string): string {
  return value
    .replace(/[%_*\\"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function quotedList(values: string[]): string {
  return `(${values.map((v) => `"${v.replace(/["\\]/g, " ")}"`).join(",")})`;
}

export function sortPeople(rows: Person[], sort: string): Person[] {
  const next = [...rows];
  next.sort((a, b) => {
    if (sort === "fresh") {
      return a.verifiedDays - b.verifiedDays || b.confidence - a.confidence || a.id.localeCompare(b.id);
    }
    if (sort === "name") return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    if (sort === "conf") return b.confidence - a.confidence || a.id.localeCompare(b.id);
    return (
      b.confidence - b.verifiedDays / 3 - (a.confidence - a.verifiedDays / 3) ||
      a.id.localeCompare(b.id)
    );
  });
  return next;
}

export interface PeopleSearchResult {
  rows: Person[];
  total: number;
  /** True when the result set hit the row cap (total is not exact). */
  capped: boolean;
  /** True when `total` came from an exact server count. */
  exact: boolean;
  error: string | null;
}

/**
 * Live contact search. Unfiltered browses use the quality index and an exact
 * count; filtered searches skip the server count (it can exceed the anon
 * statement timeout) and fetch a single page without a server sort.
 */
export async function searchPeople(
  f: Filters,
  unlocked: Record<string, number>,
  sort: string,
): Promise<PeopleSearchResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { rows: [], total: 0, capped: false, exact: false, error: "Supabase is not configured." };
  }

  const term = safeTerm(f.q);
  const facets = extractQueryFacets(f.q, blankFilters());
  const hasFacets =
    facets.places.length > 0 ||
    facets.industries.length > 0 ||
    facets.seniority.length > 0 ||
    facets.dept.length > 0;
  const textTerm = term && !hasFacets ? term : "";
  const hidden = f.hideUnlocked ? Object.keys(unlocked) : [];

  let companyIds: string[] = [];
  if (textTerm) {
    const pattern = `%${textTerm}%`;
    const { data } = await supabase
      .from("companies")
      .select("id")
      .or(`name.ilike."${pattern}",domain.ilike."${pattern}"`)
      .limit(200);
    companyIds = ((data ?? []) as Row[]).map((r) => text(r.id)).filter(Boolean);
  }

  const inner =
    f.industries.length > 0 || f.sizes.length > 0 || Boolean(f.hiring) || Boolean(f.funded);
  const select = personSelect(inner);

  const hasFilter =
    Boolean(textTerm) ||
    f.titles.length > 0 ||
    f.seniority.length > 0 ||
    f.dept.length > 0 ||
    f.places.length > 0 ||
    f.industries.length > 0 ||
    f.sizes.length > 0 ||
    f.hasEmail ||
    f.hasPhone ||
    f.whatsapp ||
    f.hiring ||
    f.funded ||
    f.changed ||
    hidden.length > 0 ||
    f.verified < 90;

  function applyFilters(query: PeopleQuery): PeopleQuery {
    let q = query;
    if (textTerm) {
      const pattern = `%${textTerm}%`;
      const parts = [`name.ilike."${pattern}"`, `title.ilike."${pattern}"`];
      if (companyIds.length) parts.push(`company_id.in.${quotedList(companyIds)}`);
      q = q.or(parts.join(","));
    }
    if (f.titles.length) {
      const or = f.titles
        .map((t) => safeTerm(t))
        .filter(Boolean)
        .map((t) => `title.ilike."%${t}%"`)
        .join(",");
      if (or) q = q.or(or);
    }
    if (f.seniority.length) q = q.in("seniority", f.seniority);
    if (f.dept.length) q = q.in("dept", f.dept);
    if (f.places.length) q = q.or(`city.in.${quotedList(f.places)},country.in.${quotedList(f.places)}`);
    if (f.industries.length) q = q.in("company.industry", f.industries);
    if (f.sizes.length) q = q.in("company.size", f.sizes);
    if (f.hasEmail) q = q.eq("email_status", "verified");
    if (f.hasPhone) q = q.eq("has_phone", true);
    if (f.whatsapp) q = q.eq("has_whatsapp", true);
    if (f.verified < 90) q = q.lte("verified_days", f.verified);
    if (f.hiring) q = q.eq("company.hiring", true);
    if (f.funded) q = q.not("company.funding", "is", null);
    if (f.changed) q = q.eq("changed_job", true);
    if (hidden.length) q = q.not("id", "in", quotedList(hidden));
    return q;
  }

  // Unfiltered browse: server order lets Postgres use the quality/name indexes
  // and an exact count stays comfortably within the anon timeout.
  if (!hasFilter) {
    const ordered =
      sort === "name"
        ? supabase
            .from("people")
            .select(select, { count: "exact" })
            .limit(PEOPLE_PAGE_LIMIT)
            .order("name", { ascending: true })
        : supabase
            .from("people")
            .select(select, { count: "exact" })
            .limit(PEOPLE_PAGE_LIMIT)
            .order("confidence", { ascending: false })
            .order("verified_days", { ascending: true })
            .order("id", { ascending: true });
    const { data, count, error } = await (ordered as unknown as PeopleQuery);
    if (error) {
      return { rows: [], total: 0, capped: false, exact: false, error: errorMessage(error) };
    }
    const rows = sortPeople(((data ?? []) as unknown as Row[]).map(mapPerson), sort);
    const total = typeof count === "number" ? count : rows.length;
    return { rows, total, capped: total > rows.length, exact: true, error: null };
  }

  const base = supabase
    .from("people")
    .select(select)
    .limit(PEOPLE_PAGE_LIMIT) as unknown as PeopleQuery;
  const first = await applyFilters(base);
  if (first.error) {
    if (isTimeout(first.error)) {
      // One retry without the embedded relation is cheaper for the planner.
      return {
        rows: [],
        total: 0,
        capped: false,
        exact: false,
        error: "This search is too broad for the server. Add another filter and try again.",
      };
    }
    return { rows: [], total: 0, capped: false, exact: false, error: errorMessage(first.error) };
  }
  const rows = sortPeople(((first.data ?? []) as unknown as Row[]).map(mapPerson), sort);
  return {
    rows,
    total: rows.length,
    capped: rows.length >= PEOPLE_PAGE_LIMIT,
    exact: false,
    error: null,
  };
}

export interface CompanySearchParams {
  q?: string;
  industry?: string;
  size?: string;
  hiring?: boolean;
}

export interface CompanySearchResult {
  rows: Company[];
  total: number;
  counts: Record<string, number>;
  capped: boolean;
  error: string | null;
}

export async function searchCompanies(
  params: CompanySearchParams,
): Promise<CompanySearchResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { rows: [], total: 0, counts: {}, capped: false, error: "Supabase is not configured." };
  }

  const term = safeTerm(params.q ?? "");
  const client = supabase;
  function build(select: string, withCount: boolean, limit: number): CompanyQuery {
    let q = client
      .from("companies")
      .select(select, withCount ? { count: "exact" } : undefined)
      .order("name", { ascending: true })
      .limit(limit) as unknown as CompanyQuery;
    if (term) {
      const pattern = `%${term}%`;
      q = q.or(`name.ilike."${pattern}",domain.ilike."${pattern}"`);
    }
    if (params.industry) q = q.eq("industry", params.industry);
    if (params.size) q = q.eq("size", params.size);
    if (params.hiring) q = q.eq("hiring", true);
    return q;
  }

  let result = await build(COMPANY_COLS, true, COMPANIES_PAGE_LIMIT);
  let exact = true;
  if (result.error && isTimeout(result.error)) {
    exact = false;
    result = await build(COMPANY_COLS, false, COMPANIES_PAGE_LIMIT);
  }
  if (result.error) {
    return { rows: [], total: 0, counts: {}, capped: false, error: errorMessage(result.error) };
  }

  const rows = ((result.data ?? []) as unknown as Row[]).map(mapCompany);
  const counts: Record<string, number> = {};
  if (rows.length) {
    const { data, error } = await supabase.rpc("company_contact_counts", {
      p_ids: rows.map((r) => r.id),
    });
    if (!error && Array.isArray(data)) {
      for (const item of data as Row[]) {
        counts[text(item.company_id)] = numberValue(item.n);
      }
    }
  }
  const total = exact && typeof result.count === "number" ? result.count : rows.length;
  return {
    rows,
    total,
    counts,
    capped: total > rows.length || (!exact && rows.length >= COMPANIES_PAGE_LIMIT),
    error: null,
  };
}

export interface PeopleResult {
  rows: Person[];
  error: string | null;
}

/**
 * Email, phone and LinkedIn for contacts this account has unlocked. The server
 * leaves out every other id, so locked contacts never reach the browser.
 */
export async function withContactDetails(rows: Person[]): Promise<PeopleResult> {
  const supabase = getSupabaseBrowserClient();
  if (!rows.length || !supabase) return { rows, error: null };
  const details = new Map<string, Row>();
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await supabase.rpc("unlocked_contacts", {
      p_ids: rows.slice(i, i + 500).map((p) => p.id),
    });
    if (error) return { rows, error: errorMessage(error) };
    for (const row of (data ?? []) as Row[]) details.set(text(row.id), row);
  }
  return {
    rows: rows.map((p) => {
      const d = details.get(p.id);
      return d
        ? { ...p, email: text(d.email), phone: text(d.phone), linkedin: text(d.linkedin) }
        : p;
    }),
    error: null,
  };
}

/** Fetch people by id (lists, saved selections, exports) preserving input order. */
export async function fetchPeopleByIds(ids: string[]): Promise<PeopleResult> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return { rows: [], error: null };
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { rows: [], error: "Supabase is not configured." };

  const found = new Map<string, Person>();
  let firstError: string | null = null;
  for (let i = 0; i < unique.length; i += 120) {
    const chunk = unique.slice(i, i + 120);
    const { data, error } = await supabase
      .from("people")
      .select(personSelect(false))
      .in("id", chunk)
      .limit(120);
    if (error) {
      firstError = firstError ?? errorMessage(error);
      continue;
    }
    for (const row of (data ?? []) as unknown as Row[]) {
      const person = mapPerson(row);
      found.set(person.id, person);
    }
  }
  const rows: Person[] = [];
  for (const id of unique) {
    const p = found.get(id);
    if (p) rows.push(p);
  }
  const detailed = await withContactDetails(rows);
  return { rows: detailed.rows, error: firstError ?? detailed.error };
}

/** Match uploaded rows to contacts. Returns row index -> contact id. */
export async function matchRows(
  rows: EnrichInput[],
): Promise<{ matches: Record<number, string>; error: string | null }> {
  const matches: Record<number, string> = {};
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { matches, error: "Supabase is not configured." };
  for (let i = 0; i < rows.length; i += 200) {
    const { data, error } = await supabase.rpc("enrich_match", { p_rows: rows.slice(i, i + 200) });
    if (error) return { matches, error: errorMessage(error) };
    for (const row of (data ?? []) as Row[]) {
      const id = text(row.person_id);
      if (id) matches[numberValue(row.i)] = id;
    }
  }
  return { matches, error: null };
}

export interface PersonResult {
  person: Person | null;
  company: Company | null;
  error: string | null;
}

export async function fetchPerson(id: string): Promise<PersonResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { person: null, company: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("people")
    .select(personSelect(false))
    .eq("id", id)
    .maybeSingle();
  if (error) return { person: null, company: null, error: errorMessage(error) };
  const row = one(data);
  if (!row) return { person: null, company: null, error: null };
  const co = one(row.company);
  const detailed = await withContactDetails([mapPerson(row)]);
  if (detailed.error) return { person: null, company: null, error: detailed.error };
  return {
    person: detailed.rows[0] ?? null,
    company: co ? mapCompany(co) : null,
    error: null,
  };
}

/** People who recently changed jobs (used by the home screen). */
export async function fetchJobChanges(limit = 3): Promise<PeopleResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { rows: [], error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("people")
    .select(personSelect(false))
    .eq("changed_job", true)
    .order("confidence", { ascending: false })
    .order("id", { ascending: true })
    .limit(limit);
  if (error) return { rows: [], error: errorMessage(error) };
  return { rows: ((data ?? []) as unknown as Row[]).map(mapPerson), error: null };
}

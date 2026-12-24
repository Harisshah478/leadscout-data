/**
 * Search and lookup helpers ported from `js/app.js` (`person`, `company`,
 * `blankFilters`, `parseQuery`, `match`, `facetCount`).
 */

import { data } from "./sample-data";
import type { Company, Person } from "./types";

export const person = (id: string): Person | undefined => data.people.find((p) => p.id === id);

export const company = (id: string): Company | undefined => data.companies.find((c) => c.id === id);

export const companyOf = (p: Person): Company | undefined => company(p.companyId);

export interface Filters {
  q: string;
  titles: string[];
  seniority: string[];
  dept: string[];
  places: string[];
  industries: string[];
  sizes: string[];
  hasEmail: boolean;
  hasPhone: boolean;
  whatsapp: boolean;
  verified: number;
  hiring: boolean;
  funded: boolean;
  changed: boolean;
  hideUnlocked: boolean;
}

export function blankFilters(): Filters {
  return {
    q: "",
    titles: [],
    seniority: [],
    dept: [],
    places: [],
    industries: [],
    sizes: [],
    hasEmail: false,
    hasPhone: false,
    whatsapp: false,
    verified: 90,
    hiring: false,
    funded: false,
    changed: false,
    hideUnlocked: false,
  };
}

const INDUSTRIES: Record<string, string> = {
  software: "Software & SaaS",
  saas: "Software & SaaS",
  tech: "Software & SaaS",
  textile: "Textiles & Apparel",
  apparel: "Textiles & Apparel",
  garment: "Textiles & Apparel",
  "real estate": "Real Estate",
  property: "Real Estate",
  developer: "Real Estate",
  logistic: "Logistics",
  freight: "Logistics",
  health: "Healthcare",
  hospital: "Healthcare",
  education: "Education",
  school: "Education",
  fintech: "Fintech",
  "e-commerce": "E-commerce",
  ecommerce: "E-commerce",
  manufactur: "Manufacturing",
  agenc: "Marketing Agency",
  pharma: "Pharmaceuticals",
  construction: "Construction",
  hotel: "Hospitality",
  hospitality: "Hospitality",
  telecom: "Telecom",
  food: "Food & Beverage",
};

const SENIORITY: Record<string, string> = {
  ceo: "C-suite",
  cfo: "C-suite",
  cto: "C-suite",
  chief: "C-suite",
  founder: "Owner",
  owner: "Owner",
  vp: "VP",
  director: "Director",
  head: "Head",
  manager: "Manager",
};

const DEPTS: Record<string, string> = {
  marketing: "Marketing",
  sales: "Sales",
  hr: "Human Resources",
  "human resources": "Human Resources",
  finance: "Finance",
  engineering: "Engineering",
  procurement: "Operations",
  operations: "Operations",
};

/** Turn a free-text query into concrete filter chips (`?q=` deep links). */
export function parseQuery(q: string, f: Filters): Filters {
  const t = ` ${q.toLowerCase()} `;

  for (const [city] of data.places) {
    if (t.includes(` ${city.toLowerCase()}`) && !f.places.includes(city)) f.places.push(city);
  }
  for (const [k, v] of Object.entries(INDUSTRIES)) {
    if (new RegExp(`\\b${k}`).test(t) && !f.industries.includes(v)) f.industries.push(v);
  }
  for (const [k, v] of Object.entries(SENIORITY)) {
    if (new RegExp(`\\b${k}s?\\b`).test(t) && !f.seniority.includes(v)) f.seniority.push(v);
  }
  for (const [k, v] of Object.entries(DEPTS)) {
    if (new RegExp(`\\b${k}\\b`).test(t) && !f.dept.includes(v)) f.dept.push(v);
  }
  return f;
}

export function match(p: Person, f: Filters, unlocked: Record<string, number>): boolean {
  const co = companyOf(p);
  if (f.titles.length && !f.titles.some((t) => p.title.toLowerCase().includes(t.toLowerCase())))
    return false;
  if (f.seniority.length && !f.seniority.includes(p.seniority)) return false;
  if (f.dept.length && !f.dept.includes(p.dept)) return false;
  if (f.places.length && !f.places.includes(p.city) && !f.places.includes(p.country)) return false;
  if (f.industries.length && !f.industries.includes(p.industry)) return false;
  if (f.sizes.length && !f.sizes.includes(p.size)) return false;
  if (f.hasEmail && p.emailStatus !== "verified") return false;
  if (f.hasPhone && !p.hasPhone) return false;
  if (f.whatsapp && !p.hasWhatsApp) return false;
  if (p.verifiedDays > f.verified) return false;
  if (f.hiring && !co?.hiring) return false;
  if (f.funded && !co?.funding) return false;
  if (f.changed && !p.changedJob) return false;
  if (f.hideUnlocked && unlocked[p.id]) return false;
  return true;
}

export type FacetKey = "places" | "seniority" | "dept" | "size" | "industry";

export function facetCount(key: FacetKey, val: string): number {
  return data.people.filter((p) =>
    key === "places" ? p.city === val || p.country === val : p[key] === val,
  ).length;
}

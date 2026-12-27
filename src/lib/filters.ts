/**
 * Client-safe filter vocabulary and free-text query parsing for the live
 * LeadScout dataset. Values mirror the distinct values stored in Supabase.
 */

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

export const SENIORITIES = [
  "C-suite",
  "VP",
  "Director",
  "Head",
  "Manager",
  "Senior",
  "Owner",
] as const;

export const DEPTS = [
  "Executive",
  "Sales",
  "Marketing",
  "Engineering",
  "Finance",
  "Operations",
  "Human Resources",
] as const;

export const INDUSTRIES = [
  "Software & SaaS",
  "Fintech",
  "Healthcare",
  "Manufacturing",
  "Food & Beverage",
  "Construction",
  "E-commerce",
  "Marketing Agency",
  "Education",
  "Real Estate",
  "Textiles & Apparel",
  "Logistics",
  "Hospitality",
  "Telecom",
  "Pharmaceuticals",
] as const;

export const SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1001-5000",
  "5000+",
] as const;

export const TITLES = [
  "Chief Executive Officer",
  "Founder",
  "Co-Founder",
  "Owner",
  "President",
  "Managing Director",
  "Chief Operating Officer",
  "Chief Financial Officer",
  "Chief Technology Officer",
  "Chief Marketing Officer",
  "Vice President",
  "VP Sales",
  "VP Marketing",
  "Director",
  "Sales Director",
  "Marketing Director",
  "Operations Director",
  "Head of Marketing",
  "Head of Sales",
  "Head of Product",
  "Head of Operations",
  "Head of Procurement",
  "Head of Engineering",
  "Engineering Manager",
  "Marketing Manager",
  "Sales Manager",
  "Business Development Manager",
  "Operations Manager",
  "Project Manager",
  "Product Manager",
  "Finance Manager",
  "HR Manager",
  "IT Manager",
  "Customer Success Manager",
  "Account Executive",
  "Account Manager",
  "Growth Lead",
  "Team Lead",
  "Software Engineer",
  "Product Owner",
] as const;

/** Major cities/countries for free-text parsing and suggestions. */
export const PLACES = [
  "New York",
  "San Francisco",
  "London",
  "Chicago",
  "Los Angeles",
  "Boston",
  "Dallas",
  "Atlanta",
  "Houston",
  "Austin",
  "Denver",
  "Toronto",
  "Seattle",
  "Minneapolis",
  "Philadelphia",
  "Baltimore",
  "San Diego",
  "Charlotte",
  "Phoenix",
  "Bengaluru",
  "Washington",
  "Portland",
  "Paris",
  "Miami",
  "Nashville",
  "Fort Lauderdale",
  "Mississauga",
  "Montreal",
  "Columbus",
  "Pittsburgh",
  "Vancouver",
  "Kansas City",
  "St. Louis",
  "Raleigh",
  "Tampa",
  "Orlando",
  "Detroit",
  "Salt Lake City",
  "Melbourne",
  "Sydney",
  "Berlin",
  "Munich",
  "Amsterdam",
  "Dublin",
  "Manchester",
  "Birmingham",
  "Edinburgh",
  "Madrid",
  "Barcelona",
  "Milan",
  "Karachi",
  "Lahore",
  "Islamabad",
  "Faisalabad",
  "Rawalpindi",
  "Dubai",
  "Abu Dhabi",
  "Riyadh",
  "Jeddah",
  "Doha",
  "Singapore",
  "Hong Kong",
  "Tokyo",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Chennai",
  "United States",
  "United Kingdom",
  "Canada",
  "India",
  "Germany",
  "France",
  "Australia",
  "Spain",
  "Netherlands",
  "Brazil",
  "Italy",
  "China",
  "United Arab Emirates",
  "Sweden",
] as const;

const INDUSTRY_KEYWORDS: Record<string, string> = {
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

const SENIORITY_KEYWORDS: Record<string, string> = {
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
  senior: "Senior",
};

const DEPT_KEYWORDS: Record<string, string> = {
  marketing: "Marketing",
  sales: "Sales",
  hr: "Human Resources",
  "human resources": "Human Resources",
  finance: "Finance",
  engineering: "Engineering",
  procurement: "Operations",
  operations: "Operations",
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Add one or more existing filters collected from a free-text query. */
export function extractQueryFacets(q: string, f: Filters): Filters {
  const t = ` ${q.toLowerCase().replace(/\s+/g, " ")} `;

  for (const place of PLACES) {
    if (new RegExp(`\\b${escapeRegex(place.toLowerCase())}\\b`).test(t) && !f.places.includes(place)) {
      f.places.push(place);
    }
  }
  for (const [k, v] of Object.entries(INDUSTRY_KEYWORDS)) {
    if (new RegExp(`\\b${escapeRegex(k)}`).test(t) && !f.industries.includes(v)) {
      f.industries.push(v);
    }
  }
  for (const [k, v] of Object.entries(SENIORITY_KEYWORDS)) {
    if (new RegExp(`\\b${escapeRegex(k)}s?\\b`).test(t) && !f.seniority.includes(v)) {
      f.seniority.push(v);
    }
  }
  for (const [k, v] of Object.entries(DEPT_KEYWORDS)) {
    if (new RegExp(`\\b${escapeRegex(k)}\\b`).test(t) && !f.dept.includes(v)) {
      f.dept.push(v);
    }
  }
  return f;
}

/** Turn a free-text query into concrete filter chips (`?q=` deep links). */
export function parseQuery(q: string, f: Filters): Filters {
  return extractQueryFacets(q, f);
}

/** True when the free-text query was fully consumed by facet extraction. */
export function queryHasFacets(q: string): boolean {
  const f = extractQueryFacets(q, blankFilters());
  return f.places.length > 0 || f.industries.length > 0 || f.seniority.length > 0 || f.dept.length > 0;
}

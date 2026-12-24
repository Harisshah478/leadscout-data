/**
 * Plan catalogue shared by the pricing page, the in-app billing screen and the admin console.
 * PROPOSED PRICING for review: the owner sets the final numbers in Admin > Plans & pricing.
 * Anchored on the live rate: Rs 1 buys 2 credits (Rs 0.50 per credit), 1 credit = 1 full contact.
 */

import { usd } from "./format";

/** Display conversion only; real billing would use the provider's rate. */
export const PKR_PER_USD = 280;

/** Annual billing discount, shown as money saved, not only %. */
export const ANNUAL_OFF = 0.2;

export interface Plan {
  id: string;
  name: string;
  for: string;
  /** `null` for pay-as-you-go, `0` for free. */
  monthly: number | null;
  credits?: number;
  oneOff?: boolean;
  perCredit?: number;
  seats: number;
  rollover?: string;
  popular?: boolean;
  feats: string[];
  cta: string;
}

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    for: "Try the data before you pay anything.",
    monthly: 0,
    credits: 100,
    oneOff: true,
    seats: 1,
    feats: [
      "100 credits on sign up, no card",
      "Search all 27 data fields",
      "Verified date on every record",
      "CSV export",
    ],
    cta: "Start free",
  },
  {
    id: "payg",
    name: "Pay as you go",
    for: "Occasional campaigns. No subscription.",
    monthly: null,
    perCredit: 0.5,
    seats: 1,
    feats: [
      "Credit packs from Rs 500",
      "Credits never expire",
      "Bounce-back guarantee",
      "CSV, Excel and Google Sheets",
    ],
    cta: "Buy credits",
  },
  {
    id: "starter",
    name: "Starter",
    for: "Freelancers and solo sales reps.",
    monthly: 4900,
    credits: 12000,
    seats: 1,
    rollover: "1×",
    feats: [
      "12,000 credits a month",
      "Unused credits roll over (up to 1×)",
      "Saved searches and job-change alerts",
      "Data enrichment upload",
      "Email support",
    ],
    cta: "Choose Starter",
  },
  {
    id: "growth",
    name: "Growth",
    for: "Small sales teams and agencies.",
    monthly: 14900,
    credits: 40000,
    seats: 3,
    rollover: "2×",
    popular: true,
    feats: [
      "40,000 credits a month",
      "3 seats with per-user credit caps",
      "WhatsApp-ready mobile numbers",
      "HubSpot, Zoho and Sheets sync",
      "API access",
      "Priority support",
    ],
    cta: "Choose Growth",
  },
  {
    id: "business",
    name: "Business",
    for: "Sales orgs that need control and volume.",
    monthly: 49000,
    credits: 150000,
    seats: 10,
    rollover: "2×",
    feats: [
      "150,000 credits a month",
      "10 seats, roles and audit log",
      "One done-for-you list each month",
      "SSO and data processing agreement",
      "Dedicated account manager",
    ],
    cta: "Talk to sales",
  },
];

export interface Pack {
  rs: number;
  credits: number;
  bonus?: string;
  best?: boolean;
}

export const packs: Pack[] = [
  { rs: 500, credits: 1000 },
  { rs: 2500, credits: 5250, bonus: "5% bonus" },
  { rs: 5000, credits: 11000, bonus: "10% bonus" },
  { rs: 10000, credits: 24000, bonus: "20% bonus", best: true },
];

/** Format a PKR amount, optionally converting to USD for the currency toggle. */
export function money(pkr: number, cur?: "PKR" | "USD"): string {
  if (cur === "USD") return usd(pkr / PKR_PER_USD);
  return "Rs " + Math.round(pkr).toLocaleString("en-US");
}

export function getPlan(id: string | null | undefined): Plan | undefined {
  return plans.find((p) => p.id === id);
}

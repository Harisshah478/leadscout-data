/** Validation and helpers ported from js/auth.js. */

const FREEMAIL = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
];

export function emailOk(email: string): boolean {
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email) && email.length <= 254;
}

/** Turn `jane.doe@acme.com` into `Jane Doe` — the prototype's fallback display name. */
export function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Company name guessed from a corporate email domain, or null for free mail. */
export function companyFromEmail(email: string): string | null {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (!domain || FREEMAIL.includes(domain)) return null;
  const base = domain.split(".")[0].replace(/[-_]/g, " ");
  return base.replace(/\b\w/g, (c) => c.toUpperCase());
}

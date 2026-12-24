import type { MetadataRoute } from "next";

const SITE_URL = "https://leadscout-data.vercel.app";
const LAST_MOD = "2026-12-24";

const PAGES: Array<[string, MetadataRoute.Sitemap[number]["changeFrequency"], number]> = [
  ["", "weekly", 1],
  ["/pricing", "weekly", 0.9],
  ["/about", "monthly", 0.6],
  ["/contact", "monthly", 0.6],
  ["/data-sources", "monthly", 0.5],
  ["/opt-out", "yearly", 0.4],
  ["/privacy", "yearly", 0.3],
  ["/terms", "yearly", 0.3],
  ["/cookies", "yearly", 0.3],
  ["/acceptable-use", "yearly", 0.3],
  ["/refund-policy", "yearly", 0.3],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(([route, changeFrequency, priority]) => ({
    url: `${SITE_URL}${route}`,
    lastModified: LAST_MOD,
    changeFrequency,
    priority,
  }));
}

import type { MetadataRoute } from "next";

const SITE_URL = "https://leadscout-data.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "*",
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "CCBot",
          "PerplexityBot",
          "ClaudeBot",
          "Claude-SearchBot",
          "Claude-User",
          "Google-Extended",
        ],
        allow: "/",
        disallow: ["/app", "/admin", "/login", "/signup", "/forgot", "/design-mockup/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

import type { Metadata } from "next";

export const SITE_URL = "https://leadscout-data.vercel.app";
const IMAGE = "/assets/og-image.png";

export function seo(title: string, description: string, path: string): Metadata {
  const fullTitle = title.includes("LeadScout") ? title : `${title} | LeadScout`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "LeadScout",
      locale: "en_US",
      title: fullTitle,
      description,
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      images: [{ url: IMAGE, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [IMAGE],
    },
  };
}

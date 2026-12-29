import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Fustat, Geist_Mono, Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { AnalyticsNotice } from "@/components/site/analytics-notice";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fustat = Fustat({
  variable: "--font-fustat",
  subsets: ["latin"],
  weight: ["800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_NAME = "LeadScout";
const SITE_URL = "https://leadscout-data.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Verified B2B contacts for Pakistan, the Gulf and beyond`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Search verified B2B contacts and companies across Pakistan, the GCC, the UK and North America. Every record shows when it was last verified.",
  icons: { icon: "/assets/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a6cdf",
};

/** Runs before paint so the saved theme never flashes (ported from js/theme.js). */
const themeScript = `(function(){try{var t=localStorage.getItem("ls2-theme");if(!t)t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t);}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${fustat.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
        <Suspense fallback={null}>
          <AnalyticsNotice />
        </Suspense>
      </body>
    </html>
  );
}

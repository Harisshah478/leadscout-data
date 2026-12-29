import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Cookie Policy",
  "What cookies, local storage and analytics LeadScout Data uses. We use no advertising or tracking cookies.",
  "/cookies",
);

const ROWS: [name: string, type: string, purpose: string, duration: string][] = [
  ["sb-*-auth-token", "Cookies (essential)", "Keep you signed in", "Until you log out"],
  [
    "ls2-theme",
    "Local storage (essential)",
    "Remembers light or dark theme",
    "Until you clear it",
  ],
  [
    "ls2-*",
    "Local and session storage (feature)",
    "Remembers your workspace layout and the notices you closed",
    "Until you clear it or close the tab",
  ],
  [
    "ls-analytics",
    "Local storage (essential)",
    "Remembers whether you allowed analytics",
    "Until you clear it",
  ],
  [
    "_ga, _ga_*",
    "Cookies (analytics, only if you allow them)",
    "Google Analytics: tells one visit from another",
    "Up to 2 years",
  ],
];

export default function CookiesPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Cookie Policy"
        lead="What this website stores in your browser, and why. Last updated 30 December 2026."
      />
      <section className="wrap doc">
        <h2>Summary</h2>
        <p>
          LeadScout Data does <b>not</b> use advertising, retargeting or social media tracking
          cookies. We store a few small items in your browser to make the site work, and we use
          Google Analytics only if you allow it.
        </p>

        <h2>What we store</h2>
        <table className="table doc-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Purpose</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([name, type, purpose, duration]) => (
              <tr key={name}>
                <td>
                  <code>{name}</code>
                </td>
                <td>{type}</td>
                <td>{purpose}</td>
                <td>{duration}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Analytics and performance</h2>
        <p>
          If you choose <b>Allow</b>, we use <b>Google Analytics 4</b> to see which public pages are
          visited and which link brought you here. It sets two cookies, and Google processes the
          data for us with advertising features turned off. If you choose <b>No thanks</b>, it does
          not load. It never runs inside the workspace or the admin console. To change your answer,
          clear this site&apos;s data in your browser.
        </p>

        <h2>Third-party fonts and forms</h2>
        <p>
          Pages load fonts from Google Fonts, which receives your IP address to serve the files. Our
          forms are processed by Formspree. See their policies for how they handle data.
        </p>

        <h2>Your choices</h2>
        <p>
          You can delete stored items at any time in your browser settings. Blocking essential
          storage may stop the theme preference or the demo history from working, but the site stays
          usable. If this policy changes we will update the date above. Questions:{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>. See also our{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </main>
  );
}

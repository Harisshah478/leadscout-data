import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Cookie Policy",
  "What cookies, local storage and analytics LeadScout Data uses. We use no advertising or tracking cookies.",
  "/cookies",
);

const ROWS: [name: string, type: string, purpose: string, duration: string][] = [
  [
    "lsd-theme",
    "Local storage (essential preference)",
    "Remembers light or dark theme",
    "Until you clear it",
  ],
  ["lsd-consent", "Local storage (essential)", "Remembers that you saw this notice", "12 months"],
  [
    "ls-preloaded",
    "Session storage (essential)",
    "Shows the loading animation once per visit",
    "Until the tab closes",
  ],
  [
    "lsd-fp-*, lsd-fc-*",
    "Local storage (feature)",
    "Find people and Find companies: your recent searches, saved sample records and chosen columns. Stays on your device and is never sent to us.",
    "Until you clear it or delete your account data",
  ],
  [
    "lsd-user",
    "Local storage (essential, member area)",
    "Keeps you signed in: your name, email and company.",
    "Until you log out",
  ],
  [
    "lsd-users",
    "Local storage (essential, member area)",
    "Accounts created on this device: name, email, company, marketing choice and a salted hash of the password (never the password itself).",
    "Until you delete your account data",
  ],
  [
    "lsd-u|<email>|…",
    "Local storage (feature, member area)",
    "Your account's data, kept separately for each account: credits, credit history, saved records, lists, billing details (name, company, email, address, tax number), saved cards (brand, last four digits, expiry and name only) and orders.",
    "Until you delete it under Account, Privacy and data",
  ],
  [
    "lsd-auth-fail",
    "Local storage (essential, security)",
    "Counts wrong passwords to pause sign-in after five attempts.",
    "About one minute",
  ],
  [
    "lsd-trial-requested",
    "Local storage (feature)",
    "Remembers that you already sent the free trial form.",
    "Until you clear it",
  ],
];

export default function CookiesPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Cookie Policy"
        lead="What this website stores in your browser, and why. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>Summary</h2>
        <p>
          LeadScout Data does <b>not</b> use advertising, retargeting or social media tracking
          cookies. We store a few small items in your browser to make the site work, and we use
          privacy-friendly analytics.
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
          We use <b>Vercel Web Analytics</b> and <b>Vercel Speed Insights</b> to count page views
          and measure loading speed. They do not use cookies to track you across sites and do not
          store personal profiles. See{" "}
          <a href="https://vercel.com/docs/analytics/privacy-policy" rel="noopener">
            Vercel&apos;s documentation
          </a>{" "}
          for details.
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

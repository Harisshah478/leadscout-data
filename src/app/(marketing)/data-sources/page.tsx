import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Data Sources and Compliance",
  "Where LeadScout Data business contact data comes from, how it is verified, the lawful basis we rely on and the service providers we use.",
  "/data-sources",
);

const SOURCES: [type: string, examples: string][] = [
  [
    "Public listings and websites",
    "Google Maps listings, company websites, public Facebook business pages",
  ],
  ["Professional networks", "LinkedIn and Sales Navigator (public professional information)"],
  [
    "Sales intelligence platforms",
    "Apollo.io, ZoomInfo, Clay, Lead411, UpLead, Seamless.AI, RocketReach, Hunter.io",
  ],
];

const PROVIDERS: [provider: string, purpose: string][] = [
  ["Vercel", "Website hosting, analytics (with your consent) and performance measurement"],
  ["Formspree", "Receiving and forwarding form submissions"],
  ["Google (Workspace and Fonts)", "Email, shared spreadsheets and web fonts"],
  ["Source platforms listed above", "Sourcing and verifying business contact data"],
];

export default function DataSourcesPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Trust"
        title="Data sources and compliance"
        lead="Where our business contact data comes from, and the providers involved. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>Where the data comes from</h2>
        <p>
          We build lists from publicly available business information and from sales intelligence
          platforms we hold accounts with, then cross-reference and deduplicate the results.
        </p>
        <table className="table doc-table">
          <thead>
            <tr>
              <th>Source type</th>
              <th>Examples</th>
            </tr>
          </thead>
          <tbody>
            {SOURCES.map(([type, examples]) => (
              <tr key={type}>
                <td>{type}</td>
                <td>{examples}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>What kind of data</h2>
        <p>
          Business contact data about people in their professional role: name, job title, seniority,
          department, business email and its status, business phone, public profile links, location,
          and company details (name, industry, keywords, size, website, address and phone). We do
          not collect sensitive categories of data such as health, political views or financial
          account details.
        </p>

        <h2>Verification</h2>
        <p>
          Emails are checked for deliverability and labelled with a status (Verified, Unverified or
          Unavailable). Records are deduplicated and reviewed before delivery.
        </p>

        <h2>Lawful basis and your rights</h2>
        <p>
          Where GDPR or UK GDPR applies we rely on legitimate interests for B2B contact data, with a
          clear way to object. Anyone can ask us to access, correct or delete their information, or
          to stop marketing contact, on our <Link href="/opt-out">opt-out page</Link>. Removed
          people are placed on a suppression list.
        </p>

        <h2>Customer responsibilities</h2>
        <p>
          Customers must use data lawfully under our{" "}
          <Link href="/acceptable-use">Acceptable Use Policy</Link>, including honouring opt-outs
          and applicable email and telemarketing laws.
        </p>

        <h2>Service providers (sub-processors)</h2>
        <table className="table doc-table">
          <thead>
            <tr>
              <th>Provider</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            {PROVIDERS.map(([provider, purpose]) => (
              <tr key={provider}>
                <td>{provider}</td>
                <td>{purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p>
          Questions: <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>.
        </p>
      </section>
    </main>
  );
}

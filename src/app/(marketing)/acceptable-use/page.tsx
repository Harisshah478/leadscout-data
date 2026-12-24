import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Acceptable Use Policy",
  "The rules for using LeadScout Data services and delivered contact data lawfully, including email, LinkedIn and phone outreach.",
  "/acceptable-use",
);

const MUST = [
  "Use data only for lawful business-to-business prospecting, research and sales activity.",
  "Identify yourself clearly in every message, give an easy way to opt out, and honour opt-outs promptly (and at the latest within 10 days).",
  "Follow the law that applies to the recipient and to you, including CAN-SPAM (US), CASL (Canada), GDPR and PECR (EU and UK) and local telemarketing rules and do-not-call lists.",
  "Respect the terms of platforms you use for outreach, including LinkedIn and your email provider.",
  "Keep delivered data secure and delete it when you no longer have a legitimate use for it.",
];

const MUST_NOT = [
  "Send spam, deceptive or misleading messages, or messages with false sender information.",
  "Use the data to harass, stalk, defraud, phish or impersonate anyone.",
  "Use the data to decide on credit, employment, housing, insurance or any consumer eligibility.",
  "Resell, sublicense, publish or share the data in bulk, or build a competing database from it.",
  "Scrape, overload, probe or attempt to break the website or its demo tools, or use bots to bypass limits.",
  "Upload data you have no right to use when requesting enrichment.",
  "Use the service for any unlawful purpose or to target people in a way that breaches their rights.",
];

export default function AcceptableUsePage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Acceptable Use Policy"
        lead="What you may and may not do with LeadScout Data services and the data we deliver. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>Purpose</h2>
        <p>
          This policy protects the people whose business details appear in our data, our customers
          and our service. It applies to everyone who uses the website, the Find people tool or any
          dataset we deliver, and forms part of our <Link href="/terms">Terms of Service</Link>.
        </p>

        <h2>You must</h2>
        <ul>
          {MUST.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>

        <h2>You must not</h2>
        <ul>
          {MUST_NOT.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>

        <h2>Enforcement</h2>
        <p>
          If we reasonably believe this policy is broken we may warn you, refuse or stop work,
          withdraw access and report unlawful activity to authorities, with no refund for the
          affected order. To report abuse of data we supplied, email{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a> or use the{" "}
          <Link href="/opt-out">opt-out page</Link>.
        </p>
      </section>
    </main>
  );
}

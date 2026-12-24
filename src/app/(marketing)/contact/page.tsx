import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { Icon } from "@/components/ui/icon";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Contact",
  "Contact LeadScout about a B2B data list, a quote or a data request.",
  "/contact",
);

const CARDS: [icon: string, title: string, body: string, href: string][] = [
  ["mail", "Email", "leadscoutdata@gmail.com", "mailto:leadscoutdata@gmail.com"],
  ["bolt", "Try it yourself", "100 free credits, no card", "/signup"],
  ["shield", "Remove my data", "Opt-out and data requests", "/opt-out"],
];

export default function ContactPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Contact"
        title="Tell us who you want to reach."
        lead="Send your target industry, location, estimated number of contacts and the fields you need. We will reply with a sample or quote."
      />
      <section className="wrap doc">
        <div className="doc-cards">
          {CARDS.map(([icon, title, body, href]) => (
            <Link className="card doc-card" href={href} key={title}>
              <Icon name={icon} />
              <div>
                <b>{title}</b>
                <span>{body}</span>
              </div>
            </Link>
          ))}
        </div>

        <h2>Have a specific list in mind?</h2>
        <p>
          Include your target industry, location, approximate number of records and the fields that
          matter most to your campaign. Customers can also request a done-for-you list from inside
          the app under <Link href="/app/requests">Done-for-you</Link>.
        </p>
      </section>
    </main>
  );
}

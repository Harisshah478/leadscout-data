import Link from "next/link";
import { Logo } from "@/components/ui/icon";

const COLUMNS: { title: string; links: [label: string, href: string][] }[] = [
  {
    title: "Product",
    links: [
      ["People search", "/app/search"],
      ["Company search", "/app/companies"],
      ["Enrichment", "/app/enrich"],
      ["Integrations", "/app/integrations"],
    ],
  },
  {
    title: "Pricing",
    links: [
      ["Plans", "/pricing"],
      ["Credit packs", "/pricing#packs"],
      ["Cost calculator", "/pricing#calc"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
      ["Data sources", "/data-sources"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Opt out", "/opt-out"],
      ["Refunds", "/refund-policy"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot__grid">
          <div className="stack">
            <Link className="brand" href="/">
              <Logo />
              LeadScout
            </Link>
            <p className="muted" style={{ maxWidth: 300 }}>
              US and UK business contacts, priced in rupees.
            </p>
            <address className="foot__contact">
              <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>
            </address>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="foot__base">
          <span>© 2026 LeadScout Data</span>
          <span>Pay by JazzCash, Easypaisa or bank transfer.</span>
        </div>
      </div>
    </footer>
  );
}

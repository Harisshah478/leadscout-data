import { ExitIntent } from "@/components/site/exit-intent";
import { PricingPlans } from "@/components/site/pricing-plans";
import { Icon } from "@/components/ui/icon";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Pricing",
  "Simple LeadScout pricing in PKR or USD: 100 free credits, pay-as-you-go packs that never expire, or monthly plans with rollover. One credit unlocks one full contact.",
  "/pricing",
);

const COMPARE: [feature: string, values: string[]][] = [
  ["Credits", ["100 once", "Packs", "12,000 / mo", "40,000 / mo", "150,000 / mo"]],
  ["Seats", ["1", "1", "1", "3 (soon)", "10 (soon)"]],
  ["Credit rollover", ["–", "Never expire", "Up to 1×", "Up to 2×", "Up to 2×"]],
  ["Bounce-back guarantee", ["✓", "✓", "✓", "✓", "✓"]],
  ["WhatsApp-ready numbers", ["–", "–", "–", "✓", "✓"]],
  ["Enrichment upload", ["✓", "✓", "✓", "✓", "✓"]],
  ["CRM sync and API", ["–", "–", "–", "Soon", "Soon"]],
  ["Per-user credit caps", ["–", "–", "–", "Soon", "Soon"]],
  ["Data processing agreement", ["–", "–", "–", "–", "✓"]],
  [
    "Done-for-you list",
    ["Rs 1 / contact", "Rs 1 / contact", "Rs 1 / contact", "Rs 1 / contact", "1 included / mo"],
  ],
];

const FAQ: [q: string, a: string][] = [
  [
    "What counts as one credit?",
    "Unlocking one new contact or company. Email, phone and profile links all come with that one credit. Viewing, saving or exporting it again costs nothing.",
  ],
  [
    "What happens to unused plan credits?",
    "Starter rolls unused credits over up to one month's allowance; Growth and Business up to two. Credit packs never expire.",
  ],
  [
    "Can I switch or cancel any time?",
    "Yes. Upgrades apply immediately with a pro-rated charge. Downgrades and cancellations take effect at the end of the billing period, and you keep your credits until then.",
  ],
  [
    "Do you issue tax invoices?",
    "Every payment produces an invoice in your Billing page. Add your company name and NTN in Settings and they appear on every invoice.",
  ],
  [
    "How do JazzCash, Easypaisa and bank transfer work?",
    "Choose the method at checkout. Wallet payments add credits as soon as they are confirmed; bank transfers are applied once the transfer is reconciled, usually the same business day.",
  ],
];

export default function PricingPage() {
  return (
    <main id="main">
      <section className="hero" style={{ paddingBottom: 24 }}>
        <div className="wrap hero__in">
          <span className="eyebrow">Pricing</span>
          <h1>
            Pay for contacts, <em>not for seats you don&apos;t use.</em>
          </h1>
          <p className="lede">
            Start free with 100 credits. One credit unlocks one full contact, email and phone
            included. Re-viewing and re-exporting is always free.
          </p>
        </div>
      </section>

      <PricingPlans />

      <section className="section" aria-labelledby="cmp2-t">
        <div className="wrap">
          <div className="sh sh--c">
            <h2 id="cmp2-t">Compare plans</h2>
          </div>
          <div
            className="table-wrap"
            style={{ borderRadius: "var(--r-lg)", border: "1px solid var(--line)" }}
          >
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">Free</th>
                  <th scope="col">Pay as you go</th>
                  <th scope="col">Starter</th>
                  <th scope="col" className="us">
                    Growth
                  </th>
                  <th scope="col">Business</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([feature, values]) => (
                  <tr key={feature}>
                    <th scope="row">{feature}</th>
                    {values.map((v, i) => (
                      <td key={i} className={i === 3 ? "us" : undefined}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="guarantee" style={{ marginTop: 24 }}>
            <Icon name="shield" />
            <div>
              <b>Bounce-back guarantee.</b>{" "}
              <span className="sub">
                If an email you unlocked bounces within 30 days, report it and we return the credit.
                No forms, no arguments.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--sub" id="faq" aria-labelledby="faq-t">
        <div className="wrap">
          <div className="sh sh--c">
            <h2 id="faq-t">Billing questions</h2>
          </div>
          <div className="faq">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map(([q, a]) => ({
              "@type": "Question",
              name: q,
              acceptedAnswer: { "@type": "Answer", text: a },
            })),
          }),
        }}
      />
      <ExitIntent />
    </main>
  );
}

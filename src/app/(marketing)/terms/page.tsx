import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Terms of Service",
  "The terms that apply when you use the LeadScout Data website and order business contact data, lead lists, LinkedIn outreach or email marketing services.",
  "/terms",
);

export default function TermsPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Terms of Service"
        lead="The rules for using the LeadScout Data website and services. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>1. Agreement</h2>
        <p>
          By using this website or ordering from LeadScout Data you agree to these terms and to our{" "}
          <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use the
          site or services.
        </p>

        <h2>2. Our services</h2>
        <p>
          We provide custom B2B contact data and lead lists (up to 27 fields per record), LinkedIn
          outreach and email marketing support. Datasets are delivered as CSV, Excel or Google
          Sheets, normally within 1 to 2 business days of the scope being agreed. Sample records
          shown on the website, including those in the Find people demo, are fictional examples.
        </p>

        <h2>3. Free trial</h2>
        <p>
          New customers may request up to 100 free contacts to evaluate quality. The trial is
          limited to one per business and may be refused or withdrawn if we suspect abuse.
        </p>

        <h2>4. Pricing and payment</h2>
        <p>
          Pricing is shown on the <Link href="/pricing">Pricing page</Link> (currently Rs 1 per
          contact). Custom projects are quoted before work starts. Payment terms for custom and
          done-for-you orders are confirmed in writing for each order; app credits are paid at
          checkout (see section 4A). Delivery of a full dataset may be conditional on payment or on
          approval of a sample.
        </p>

        <h2>4A. Credits and online payments</h2>
        <p>
          You can buy credits in the app. Rs 1 buys 2 credits, and each net new contact or company
          you unlock uses 1 credit. Records you have already saved are free to view, export and add
          to lists. The price, the number of credits and the total are shown on the checkout page
          before you pay, and you must confirm them and agree to these terms to complete a purchase.
          Prices are in Pakistani rupees (PKR); any tax or card fee charged by your bank or payment
          provider is shown by them.
        </p>
        <p>
          Credits are a digital product added to your account as soon as payment succeeds, and we
          email or show you a receipt. When live card payments are switched on they will be handled
          by a PCI-DSS compliant payment provider; we do not see or store your full card number or
          CVC, only the card brand, last four digits and expiry if you choose to save a card.
          Credits are personal to your account and cannot be transferred, resold or exchanged for
          cash. Credits that have been used to unlock records are not refundable; unused credits and
          failed deliveries are covered by the <Link href="/refund-policy">Refund Policy</Link>.
          During the demo period no payment is taken and credits have no cash value.
        </p>

        <h2>5. Data quality and replacements</h2>
        <p>
          We review, verify and deduplicate data before delivery, but business data changes
          constantly, so we cannot promise that every record is accurate or current. If you report
          records that bounce or are clearly incorrect within 7 days of delivery, we will review
          them and replace valid claims with equivalent records where possible.
        </p>

        <h2>6. Acceptable use</h2>
        <p>
          You agree to use data we supply only for lawful business-to-business purposes. You must
          not: send unsolicited messages in breach of applicable laws (including CAN-SPAM, CASL,
          GDPR and PECR); ignore opt-out requests; use the data for harassment, fraud, credit,
          employment, housing or insurance decisions; or resell, publish or share the data in bulk
          without our written permission. You are responsible for complying with the laws that apply
          to your campaigns, including honouring unsubscribe and removal requests promptly.
        </p>

        <h2>7. Intellectual property</h2>
        <p>
          The website, brand, design and software are owned by LeadScout Data. Once paid for, you
          receive a non-exclusive licence to use your delivered dataset for your own internal
          business purposes under section 6.
        </p>

        <h2>8. Disclaimers</h2>
        <p>
          The website and services are provided &quot;as is&quot; and &quot;as available&quot;. To
          the extent permitted by law we disclaim all warranties, including fitness for a particular
          purpose and uninterrupted or error-free operation. We do not guarantee campaign results,
          response rates or sales.
        </p>

        <h2>9. Limitation of liability</h2>
        <p>
          To the extent permitted by law, our total liability for any claim relating to the services
          is limited to the amount you paid for the order that gave rise to the claim, and we are
          not liable for indirect, incidental or consequential losses, including lost profits.
        </p>

        <h2>10. Suspension and termination</h2>
        <p>
          We may suspend or end access if these terms are broken or the law requires it. Sections
          that by their nature should survive termination will continue to apply.
        </p>

        <h2>11. Governing law</h2>
        <p>
          These terms are governed by the laws of Pakistan, and the courts of Pakistan have
          jurisdiction, unless mandatory consumer or data protection law in your country says
          otherwise.
        </p>

        <h2>12. Changes and contact</h2>
        <p>
          We may update these terms and will change the date above when we do. Questions:{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>.
        </p>
      </section>
    </main>
  );
}

import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Refund and Replacement Policy",
  "LeadScout Data refund and replacement policy for delivered lead lists, including how to report bad records and the time limits that apply.",
  "/refund-policy",
);

const REFUNDS = [
  "If we cannot deliver the agreed scope (fields, filters or volume) and cannot replace the shortfall, we will refund the part of the order that was not delivered.",
  "If we miss the agreed delivery time by more than 5 business days and you cancel before delivery, you will be refunded in full.",
  "Refunds are made to the original payment method within 14 days of approval.",
];

const NOT_REFUNDABLE = [
  "Campaign outcomes such as low reply rates, no sales or spam-folder placement caused by your sending setup.",
  "Records that were accurate at delivery but became out of date after the 7-day window.",
  "Orders where this policy or the Acceptable Use Policy was broken.",
  "Custom work already delivered and used, unless it did not match the agreed scope.",
];

export default function RefundPolicyPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Refund and Replacement Policy"
        lead="What happens if a delivered list does not meet the agreed scope. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>Free trial</h2>
        <p>The 100 free contacts are provided at no charge, so there is nothing to refund.</p>

        <h2>Replacement of bad records</h2>
        <p>
          Business data decays, so some records will be out of date. If you tell us within{" "}
          <b>7 days of delivery</b> which records bounce or are clearly wrong (for example the
          person has left the company or the email is invalid), we will review them and replace
          valid claims with equivalent records where they exist. Please send the list of records
          and, for emails, the bounce messages.
        </p>

        <h2>Refunds</h2>
        <ul>
          {REFUNDS.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>

        <h2>Credit purchases</h2>
        <p>
          Credits bought online are a digital product delivered to your account immediately. If you
          contact us within 14 days of purchase, we will refund credits you have not used, to the
          original payment method within 14 days of approval. Credits already used to unlock
          contacts or companies are not refundable, because the records have been delivered to you.
          If you were charged and the credits did not arrive, or you were charged twice, we will fix
          it or refund the charge in full. Email leadscoutdata@gmail.com with your order number.
        </p>

        <h2>What is not refundable</h2>
        <ul>
          {NOT_REFUNDABLE.map((li) => (
            <li key={li}>
              {li.includes("Acceptable Use Policy") ? (
                <>
                  Orders where this policy or the{" "}
                  <Link href="/acceptable-use">Acceptable Use Policy</Link> was broken.
                </>
              ) : (
                li
              )}
            </li>
          ))}
        </ul>

        <h2>How to ask</h2>
        <p>
          Email <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a> with your order
          details. We reply within 2 business days. Nothing here limits any rights you have under
          mandatory consumer law.
        </p>
      </section>
    </main>
  );
}

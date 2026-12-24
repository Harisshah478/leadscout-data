import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Privacy Policy",
  "How LeadScout Data collects, uses and protects personal information from website visitors, trial requests and the business contact data we supply.",
  "/privacy",
);

const COLLECT = [
  <>
    <b>Free trial and quote requests:</b> your name, work email, company name, country and a
    description of the leads you want. You provide this through our form.
  </>,
  <>Emails you send us: the content of messages and any files you share.</>,
  <>
    <b>Member area (stored on your device):</b> if you create an account, your name, email, company,
    a salted hash of your password, credits and credit history, saved records, lists, billing
    details (name, company, email, address, tax number), order history and, if you choose to save a
    card, its brand, last four digits, expiry and cardholder name. We never store full card numbers
    or CVCs. At present this data is kept only in your browser and is not sent to us; see the{" "}
    <Link href="/cookies">Cookie Policy</Link> for each item.
  </>,
  <>
    <b>Fonts:</b> pages load fonts from Google Fonts, which receives your IP address to deliver
    them.
  </>,
  <>
    <b>Usage data:</b> anonymous, aggregated page views and site performance measurements (see our{" "}
    <Link href="/cookies">Cookie Policy</Link>).
  </>,
];

const USES = [
  "To respond to requests, prepare and deliver samples and datasets, and provide support.",
  "To operate, secure and improve the website.",
  "To send service messages about your request. We only send marketing emails to people who asked to hear from us or where the law allows, and every marketing email includes an unsubscribe option.",
  "To meet legal obligations and to prevent misuse of our service.",
];

export default function PrivacyPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Legal"
        title="Privacy Policy"
        lead="How LeadScout Data collects, uses and protects personal information. Last updated 16 December 2026."
      />
      <section className="wrap doc">
        <h2>1. Who we are</h2>
        <p>
          LeadScout Data (&quot;we&quot;, &quot;us&quot;) provides B2B contact data, lead lists,
          LinkedIn outreach and email marketing services. You can reach us at{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>.
        </p>

        <h2>2. Information we collect</h2>
        <h3>From visitors and customers</h3>
        <ul>
          {COLLECT.map((li, i) => (
            <li key={i}>{li}</li>
          ))}
        </ul>

        <h3>Business contact data we supply</h3>
        <p>
          Our core service is compiling business contact records (such as name, job title, business
          email, business phone, company details and public profile links) from publicly available
          sources and sales intelligence platforms. This data relates to people in their
          professional capacity. If your details are in our data and you want them removed, use our{" "}
          <Link href="/opt-out">opt-out page</Link>.
        </p>

        <h2>3. How we use information</h2>
        <ul>
          {USES.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>

        <h2>4. Legal bases (where GDPR or UK GDPR applies)</h2>
        <p>
          Consent (for example when you submit the trial form and tick the consent box), performance
          of a contract or steps before a contract (preparing your list), and our legitimate
          interests in running a business data service and in providing business-to-business contact
          information, balanced against your rights.
        </p>

        <h2>5. Who we share information with</h2>
        <p>
          We do not sell your personal information collected through this website. We use service
          providers to run the site: <b>Vercel</b> (hosting, analytics and performance measurement),{" "}
          <b>Formspree</b> (processing form submissions and forwarding them to us by email) and{" "}
          <b>Google</b> (email and shared spreadsheets used to deliver work). They process data only
          to provide those services. We may disclose information if required by law.
        </p>

        <h2>6. International transfers</h2>
        <p>
          Our providers may process data in countries other than your own, including the United
          States. Where required, we rely on appropriate safeguards such as standard contractual
          clauses offered by those providers.
        </p>

        <h2>7. Retention</h2>
        <p>
          Member-area data stays on your device until you delete it under Account, Privacy and data
          (which removes only your own account&apos;s data) or clear your browser storage. Trial and
          quote requests are kept while we are working with you and for up to 24 months afterwards,
          unless you ask us to delete them sooner. Delivered datasets are kept only as long as
          needed to support the order and replacements. Opt-out records are kept so that removed
          individuals are not added again.
        </p>

        <h2>8. Your rights</h2>
        <p>
          Depending on where you live, you may have the right to access, correct, delete or export
          your personal information, to object to or restrict processing, to withdraw consent at any
          time and to complain to your data protection authority. Email{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a> or use the{" "}
          <Link href="/opt-out">opt-out form</Link>. We aim to respond within 30 days. California
          residents may also ask us to disclose or delete personal information; we do not sell
          personal information collected through this website.
        </p>

        <h2>9. Security</h2>
        <p>
          We use HTTPS, access controls and reputable providers to protect information. No method of
          transmission or storage is completely secure, so we cannot guarantee absolute security.
        </p>

        <h2>10. Children</h2>
        <p>
          Our services are for businesses and are not directed to children under 16. We do not
          knowingly collect their information.
        </p>

        <h2>11. Changes</h2>
        <p>We may update this policy and will change the date above when we do.</p>

        <h2>12. Contact</h2>
        <p>
          Questions or requests:{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>.
        </p>
      </section>
    </main>
  );
}

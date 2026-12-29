import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { PublicForm } from "@/components/site/public-form";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Data Removal and Opt-Out",
  "Ask LeadScout Data to remove, correct or suppress your business contact information, or to stop receiving marketing emails.",
  "/opt-out",
);

const HOW_IT_WORKS = [
  "Tell us the email address (or LinkedIn profile) the record is under, and what you want us to do.",
  "We verify the request, then remove or correct the record and add you to a suppression list so you are not added again.",
  "We aim to complete requests within 30 days, usually much sooner, and will confirm by email.",
];

export default function OptOutPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="Your data"
        title="Remove or correct your information"
        lead="If your business contact details appear in LeadScout Data records and you want them removed, corrected or not used, tell us here."
      />
      <section className="wrap doc">
        <h2>How it works</h2>
        <ul>
          {HOW_IT_WORKS.map((li) => (
            <li key={li}>{li}</li>
          ))}
        </ul>

        <PublicForm
          action="https://formspree.io/f/mwlkyaoe"
          success="Thanks, your request is received. We will confirm by email once it is done, within 30 days at the latest."
          submitLabel="Submit request"
          privacyRequest
        >
          <input type="hidden" name="form_type" value="data-removal-request" />
          <input type="hidden" name="_subject" value="Data removal request - LeadScout Data" />
          <input
            type="text"
            name="_gotcha"
            style={{ position: "absolute", left: -9999 }}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <input
            className="input"
            type="text"
            name="name"
            placeholder="Full name"
            aria-label="Full name"
            autoComplete="name"
            required
          />
          <input
            className="input"
            type="email"
            name="email"
            placeholder="Email address to remove or correct"
            aria-label="Email address to remove or correct"
            autoComplete="email"
            required
          />
          <input
            className="input"
            type="text"
            name="company"
            placeholder="Company name (optional)"
            aria-label="Company name"
            autoComplete="organization"
          />
          <select
            className="select"
            name="request_type"
            aria-label="Request type"
            required
            defaultValue=""
          >
            <option value="" disabled>
              What would you like us to do?
            </option>
            <option value="remove">Delete my information</option>
            <option value="correct">Correct my information</option>
            <option value="access">Send me a copy of my information</option>
            <option value="stop-marketing">Stop marketing emails</option>
          </select>
          <textarea
            className="textarea"
            name="details"
            rows={3}
            placeholder="Anything that helps us find the record, such as your LinkedIn URL or company"
            aria-label="Details"
          />
          <label className="check">
            <input type="checkbox" name="consent" value="agreed" required />
            <span>
              I confirm I am the person concerned or authorised to act for them, and agree to the{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </span>
          </label>
        </PublicForm>

        <p>
          Prefer email? Write to{" "}
          <a href="mailto:leadscoutdata@gmail.com">leadscoutdata@gmail.com</a>. See our{" "}
          <Link href="/privacy">Privacy Policy</Link> for your rights.
        </p>
      </section>
    </main>
  );
}

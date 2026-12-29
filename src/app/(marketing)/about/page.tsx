import Link from "next/link";
import { DocHero } from "@/components/site/doc-hero";
import { Icon } from "@/components/ui/icon";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "About",
  "LeadScout builds B2B contact data around your target audience, with most contacts in the US and UK and prices in rupees.",
  "/about",
);

const WHY: [strong: string, body: string][] = [
  [
    "Direct and focused.",
    "Work directly with our team throughout your project. No unnecessary layers or complicated handoffs.",
  ],
  [
    "Targeted to your requirements.",
    "Every dataset is built around your selected industry, location, company size, niche or keywords instead of relying on a generic list.",
  ],
  [
    "Clean and organized.",
    "Records are reviewed, deduplicated and structured before delivery so the final dataset is easier to use.",
  ],
  [
    "Delivered your way.",
    "Choose CSV, Excel or Google Sheets based on how you plan to manage and use the data.",
  ],
];

export default function AboutPage() {
  return (
    <main id="main">
      <DocHero
        eyebrow="About"
        title="Data built around your target audience."
        lead="LeadScout helps freelancers and agencies in Pakistan reach decision makers in the US, the UK and beyond."
      />
      <section className="wrap doc">
        <p>
          Finding the right prospects is often more difficult than reaching them. Business
          information can be spread across directories, company websites, social platforms and sales
          intelligence databases.
        </p>
        <p>
          LeadScout Data brings relevant information together, structures it into a consistent
          format and removes duplicate records so you can spend less time cleaning spreadsheets and
          more time working your pipeline.
        </p>
        <p>
          Each project is scoped around the audience you want to reach. You can define the industry,
          location, company size, niche, keywords and the fields required for your workflow.
        </p>
        <p>
          Whether you need a focused list for one city or a larger dataset covering an entire
          industry, the goal is the same: deliver useful, organized data that matches your targeting
          requirements.
        </p>

        <h2>Sources and tools we work with</h2>
        <p>
          Different audiences require different sources. We use relevant public listings and sales
          intelligence platforms, then combine and cross reference available information to build a
          more complete dataset. See <Link href="/data-sources">data sources</Link> for details.
        </p>

        <h2>Why LeadScout</h2>
        <ul className="ticks">
          {WHY.map(([strong, body]) => (
            <li key={strong}>
              <Icon name="check" />
              <span>
                <strong>{strong}</strong> {body}
              </span>
            </li>
          ))}
        </ul>

        <div className="doc-cta">
          <div>
            <h2>Have a target audience in mind?</h2>
            <p>
              Start with 100 free credits, or tell us what you need and we will build the list for
              you.
            </p>
          </div>
          <div className="row">
            <Link className="btn btn--primary btn--lg" href="/signup">
              Get 100 free contacts
            </Link>
            <Link className="btn btn--secondary btn--lg" href="/contact">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

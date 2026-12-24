import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { CtaBand } from "@/components/site/cta-band";
import { DemoSearch } from "@/components/site/demo-search";
import { ExitIntent } from "@/components/site/exit-intent";
import { seo } from "@/lib/seo";

export const metadata = seo(
  "Verified B2B contacts for Pakistan, the Gulf and beyond",
  "Search verified B2B contacts and companies across Pakistan, the GCC, the UK and North America. Every record shows when it was last verified. 100 free credits, no card, and bounced emails are credited back.",
  "/",
);

const ASSURE = ["No credit card", "Credits never expire on packs", "Bounced email = credit back"];

const FEATURES: [icon: string, title: string, body: string][] = [
  [
    "search",
    "Search 27 fields",
    "Title, seniority, department, industry, company size, city, tech stack, hiring and funding signals. Suggestions appear as you type.",
  ],
  [
    "shield",
    "Verified date on every row",
    "See when each email was checked, its confidence score and where it came from, before you spend a credit.",
  ],
  [
    "refresh",
    "Bounce-back guarantee",
    "If an unlocked email bounces within 30 days, report it and the credit is returned automatically.",
  ],
  [
    "whatsapp",
    "WhatsApp-ready numbers",
    "Mobile numbers flagged when they are on WhatsApp, the channel your Pakistani and Gulf buyers actually answer.",
  ],
  [
    "upload",
    "Enrich your own lists",
    "Upload a CSV of names or domains and fill in the missing emails, phones and company data in one pass.",
  ],
  [
    "users",
    "Team controls",
    "Shared credit pool, per-user caps, roles and an activity log, so a manager always knows where credits went.",
  ],
];

const STEPS: [title: string, body: string][] = [
  [
    "Describe your buyer",
    "Type it in plain words or use filters. You see how many contacts match before spending anything.",
  ],
  [
    "Unlock the best fits",
    "Preview names, titles and freshness for free. One credit reveals the full contact: email, phone and profile.",
  ],
  [
    "Export or sync",
    "Download CSV or Excel, or push straight to your CRM. Prefer us to do it? Order a done-for-you list.",
  ],
];

const COMPARE: [row: string, us: string, them: string][] = [
  ["Pay in Pakistani rupees", "JazzCash, Easypaisa, card, bank", "USD card only"],
  ["Credits expire", "Never, on credit packs", "Usually monthly"],
  ["Phone numbers", "Included in the same credit", "Often extra credits"],
  ["Verification date shown", "On every record", "Rarely"],
  ["Bounced email", "Credit returned", "Varies"],
  ["Pakistan & GCC focus", "Core coverage", "Thin coverage"],
];

const QUOTES: [quote: string, avatar: string][] = [
  [
    "“We booked meetings with textile buyers we could never find on global tools, and paid in rupees.”",
    "Customer One",
  ],
  [
    "“The verified-date column alone saved us from burning credits on stale contacts.”",
    "Customer Two",
  ],
  [
    "“Credit caps per rep meant I could give the whole team access without worrying about the bill.”",
    "Customer Three",
  ],
];

const TRUST: [icon: string, title: string, body: string][] = [
  [
    "globe",
    "Source on every record",
    "We show where each contact came from, so you can judge it yourself.",
  ],
  [
    "shield",
    "One-click opt-out",
    "Anyone can remove themselves. Requests are tracked and suppressed across all accounts.",
  ],
  [
    "lock",
    "Secure payments",
    "Payments go through the payment provider. LeadScout never stores card numbers.",
  ],
  [
    "activity",
    "Full audit trail",
    "Every unlock, export and admin change is logged and visible to workspace owners.",
  ],
];

const FAQ: [q: string, a: string][] = [
  [
    "What does one credit get me?",
    "One credit unlocks one full contact: email, phone (when we have it) and profile links. Looking at it again, saving it to more lists or exporting it again is free.",
  ],
  [
    "Do I need a card to start?",
    "No. Every new account gets 100 credits to test the data. You only add a payment method when you want more.",
  ],
  [
    "What happens if an email bounces?",
    "Report it within 30 days of unlocking, from the contact or your export, and the credit is returned to your balance.",
  ],
  [
    "Which payment methods do you accept?",
    "Debit and credit cards, JazzCash, Easypaisa and bank transfer, all in PKR. Teams outside Pakistan can pay by card in USD.",
  ],
  [
    "Can you build the list for me?",
    "Yes. Tell us your audience and our team sources, verifies and delivers it in CSV, Excel or Google Sheets, usually within 1 to 2 business days.",
  ],
  [
    "Where does the data come from?",
    "Public company websites, business registries, public professional profiles, event lists and licensed partners. The source is shown on each record.",
  ],
];

export default function HomePage() {
  return (
    <main id="main">
      {/* HERO: one clear promise, one primary action, risk removed next to the button */}
      <section className="hero">
        <div className="wrap hero__in">
          <Link className="pill" href="/#data">
            <span className="badge badge--ok badge--dot">Verified</span> Every record shows the date
            it was last checked <span aria-hidden="true">→</span>
          </Link>
          <h1>
            Reach the decision makers <em>other databases miss.</em>
          </h1>
          <p className="lede">
            Search verified emails, mobile and WhatsApp numbers for B2B buyers in Pakistan, the Gulf
            and beyond. Pay in rupees, only for contacts you unlock, and get credits back for
            anything that bounces.
          </p>
          <div className="hero__cta">
            <Link className="btn btn--primary btn--lg" href="/signup">
              Get 100 free contacts
            </Link>
            <Link className="btn btn--secondary btn--lg" href="/#demo">
              Try a search first
            </Link>
          </div>
          <div className="assure" aria-label="What you get">
            {ASSURE.map((a) => (
              <span key={a}>
                <Icon name="check" />
                {a}
              </span>
            ))}
          </div>

          {/* LIVE DEMO: try before signup; the query carries into sign-up */}
          <DemoSearch />
        </div>
      </section>

      {/* PROOF: only figures already true for LeadScout today */}
      <section className="wrap" aria-label="Key facts">
        <div className="stats">
          <div>
            <b>27</b>
            <span>data fields per contact</span>
          </div>
          <div>
            <b>13+</b>
            <span>data sources cross-checked</span>
          </div>
          <div>
            <b>Rs 0.50</b>
            <span>per contact on pay as you go</span>
          </div>
          <div>
            <b>1–2 days</b>
            <span>for done-for-you lists</span>
          </div>
        </div>
      </section>

      <section className="section" id="product">
        <div className="wrap">
          <div className="sh sh--c">
            <span className="eyebrow">The platform</span>
            <h2>Everything from first search to booked meeting</h2>
            <p>
              Built like the global tools your team already knows, priced and sourced for the
              markets they ignore.
            </p>
          </div>
          <div className="features">
            {FEATURES.map(([icon, title, body]) => (
              <div className="feature" key={title}>
                <span className="feature__ico">
                  <Icon name={icon} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--sub" id="data">
        <div className="wrap">
          <div className="split">
            <div className="split__copy">
              <span className="eyebrow">Data you can check</span>
              <h3>Know how fresh a contact is before you pay for it</h3>
              <p>
                Most databases hide their age. LeadScout shows the verification date, confidence and
                source on every record, and never charges twice for a contact you already unlocked.
              </p>
              <ul className="ticks">
                <li>
                  <Icon name="check" />
                  Status: verified, likely or unverified
                </li>
                <li>
                  <Icon name="check" />
                  Re-viewing and re-exporting unlocked records is free
                </li>
                <li>
                  <Icon name="check" />
                  Job-change alerts when a saved contact moves company
                </li>
              </ul>
            </div>
            <div className="shot" aria-hidden="true">
              <div className="row">
                <Avatar name="Ayesha Malik" large />
                <div className="grow">
                  <b>Ayesha Malik</b>
                  <div className="muted">Head of Marketing · Indus Textiles</div>
                </div>
                <span className="badge badge--ok badge--dot">Verified</span>
              </div>
              <hr className="divider" style={{ margin: "4px 0" }} />
              <div className="row row--between">
                <span className="muted">Email</span>
                <span className="mono">amalik@industextiles.pk</span>
              </div>
              <div className="row row--between">
                <span className="muted">Mobile</span>
                <span className="mono">
                  +92 300 ••• 4471 <span className="badge badge--ok">WhatsApp</span>
                </span>
              </div>
              <div className="row row--between">
                <span className="muted">Last verified</span>
                <span>6 days ago</span>
              </div>
              <div className="row row--between">
                <span className="muted">Confidence</span>
                <span className="row">
                  <span className="progress progress--ok" style={{ width: 90 }}>
                    <i style={{ width: "96%" }} />
                  </span>
                  <b className="mono">96</b>
                </span>
              </div>
              <div className="row row--between">
                <span className="muted">Source</span>
                <span>Company website</span>
              </div>
            </div>
          </div>

          <div className="split">
            <div className="shot" aria-hidden="true">
              <div className="row row--between">
                <b>Team credits</b>
                <span className="mono muted">27,460 left</span>
              </div>
              <div className="progress">
                <i style={{ width: "31%" }} />
              </div>
              <div className="row">
                <Avatar name="Bilal Ahmed" />
                <span className="grow">Bilal · Member</span>
                <span className="mono">1,430 / 2,000</span>
              </div>
              <div className="row">
                <Avatar name="Sana Qureshi" />
                <span className="grow">Sana · Member</span>
                <span className="mono">310 / 2,000</span>
              </div>
              <div className="row">
                <Avatar name="Ayesha Malik" />
                <span className="grow">Ayesha · Admin</span>
                <span className="mono">960 / 5,000</span>
              </div>
            </div>
            <div className="split__copy">
              <span className="eyebrow">Built for teams</span>
              <h3>One credit pool, clear limits, no surprises</h3>
              <p>
                Invite your team, give each person a monthly credit cap and see every unlock and
                export in the activity log. Owners approve top-ups, members just prospect.
              </p>
              <ul className="ticks">
                <li>
                  <Icon name="check" />
                  Roles: owner, admin, member, viewer
                </li>
                <li>
                  <Icon name="check" />
                  Low-credit alerts before anyone runs out
                </li>
                <li>
                  <Icon name="check" />
                  Sync to HubSpot, Zoho CRM or Google Sheets
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sh sh--c">
            <span className="eyebrow">How it works</span>
            <h2>From sign up to export in three steps</h2>
          </div>
          <div className="steps">
            {STEPS.map(([title, body]) => (
              <div className="step" key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--sub" aria-labelledby="cmp-t">
        <div className="wrap">
          <div className="sh sh--c">
            <span className="eyebrow">Why LeadScout</span>
            <h2 id="cmp-t">Made for the markets global tools treat as an afterthought</h2>
          </div>
          <div
            className="table-wrap"
            style={{ borderRadius: "var(--r-lg)", border: "1px solid var(--line)" }}
          >
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col" />
                  <th scope="col" className="us">
                    LeadScout
                  </th>
                  <th scope="col">Typical global data tool</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([row, us, them]) => (
                  <tr key={row}>
                    <th scope="row">{row}</th>
                    <td className="us">
                      <Icon name="check" /> {us}
                    </td>
                    <td>
                      <span className="no">{them}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="q-t">
        <div className="wrap">
          <div className="sh sh--c">
            <span className="eyebrow">Customers</span>
            <h2 id="q-t">What teams say</h2>
            <p>Placeholders: replace with real, attributed customer quotes before launch.</p>
          </div>
          <div className="quotes">
            {QUOTES.map(([quote, who]) => (
              <figure className="quote" key={who}>
                <span className="slot">Sample quote</span>
                <p>{quote}</p>
                <figcaption className="row">
                  <Avatar name={who} />
                  <span>
                    <b>Customer name</b>
                    <br />
                    <span className="muted">Role, Company</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--ink" id="trust" aria-labelledby="t-t">
        <div className="wrap">
          <div className="sh">
            <span className="eyebrow" style={{ color: "#7ee2b2" }}>
              Trust &amp; privacy
            </span>
            <h2 id="t-t">Responsible data, by design</h2>
            <p>
              Business contact data only, from listed sources, with a working opt-out for anyone in
              it.
            </p>
          </div>
          <div className="trust">
            {TRUST.map(([icon, title, body]) => (
              <div key={title}>
                <Icon name={icon} />
                <b>{title}</b>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-t">
        <div className="wrap">
          <div className="sh sh--c">
            <h2 id="faq-t">Questions, answered</h2>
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

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <CtaBand />
        </div>
      </section>

      <ExitIntent />
    </main>
  );
}

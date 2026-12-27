"use client";

import Link from "next/link";
import { Callout } from "@/components/ui/form";
import { Icon, type IconName } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";

const INT: [id: string, name: string, desc: string, icon: IconName][] = [
  ["hubspot", "HubSpot", "Push contacts and companies, avoid duplicates.", "building"],
  ["zoho", "Zoho CRM", "Sync leads with owner assignment.", "layers"],
  ["sheets", "Google Sheets", "Send any list to a live sheet.", "file"],
  ["salesforce", "Salesforce", "Create leads or contacts on export.", "globe"],
  ["zapier", "Zapier", "Trigger 6,000+ apps on new unlocks.", "bolt"],
  ["webhook", "Webhooks", "POST every unlock to your endpoint.", "link"],
];

export function IntegrationsView() {
  return (
    <>
      <PageHeader
        title="API & integrations"
        desc="Connect LeadScout to the tools your team already uses."
      />
      <Callout tone="info" icon="plug">
        <span>
          Integrations and API keys are not enabled yet.{" "}
          <Link href="/contact">Contact us</Link> if you need a custom sync.
        </span>
      </Callout>
      <div className="grid-3">
        {INT.map(([id, name, desc, icon]) => (
          <section className="card" key={id}>
            <div className="card__bd stack">
              <div className="row">
                <span className="feature__ico">
                  <Icon name={icon} />
                </span>
                <b className="grow">{name}</b>
                <span className="badge badge--info">Coming soon</span>
              </div>
              <p className="sub">{desc}</p>
            </div>
          </section>
        ))}
      </div>

      <section className="card">
        <div className="card__hd">
          <h2>API keys</h2>
        </div>
        <div className="card__bd stack">
          <p className="muted">
            API access isn&apos;t available yet, so no keys have been issued for this workspace.
          </p>
          <div>
            <Link className="btn btn--secondary" href="/contact">
              Ask about API access
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { IntegrationsView } from "@/components/app/views/integrations";

export const metadata: Metadata = {
  title: "API & integrations",
  description: "Connect LeadScout to the tools your team already uses.",
  robots: { index: false, follow: false },
};

export default function IntegrationsPage() {
  return <IntegrationsView />;
}

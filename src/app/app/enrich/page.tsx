import type { Metadata } from "next";
import { EnrichView } from "@/components/app/views/enrich";

export const metadata: Metadata = {
  title: "Enrich a file",
  description: "Upload a CSV and fill in missing contact fields.",
  robots: { index: false, follow: false },
};

export default function EnrichPage() {
  return <EnrichView />;
}

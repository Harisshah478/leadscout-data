import type { Metadata } from "next";
import { ExportsView } from "@/components/app/views/exports";

export const metadata: Metadata = {
  title: "Exports",
  description: "Every file you have exported from LeadScout.",
  robots: { index: false, follow: false },
};

export default function ExportsPage() {
  return <ExportsView />;
}

import type { Metadata } from "next";
import { SupportView } from "@/components/app/views/support";

export const metadata: Metadata = {
  title: "Support",
  description: "Ask the LeadScout team for help and read their replies.",
  robots: { index: false, follow: false },
};

export default function SupportPage() {
  return <SupportView />;
}

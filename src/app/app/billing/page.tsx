import type { Metadata } from "next";
import { BillingView } from "@/components/app/views/billing";

export const metadata: Metadata = {
  title: "Billing & credits",
  description: "Your plan, balance, payment methods and invoices.",
  robots: { index: false, follow: false },
};

export default function BillingPage() {
  return <BillingView />;
}

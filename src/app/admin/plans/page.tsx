import type { Metadata } from "next";
import { PlansView } from "@/components/admin/views/plans";

export const metadata: Metadata = {
  title: "Admin · Plans & pricing",
  description: "Edit plans, coupons and credit packs.",
  robots: { index: false, follow: false },
};

export default function AdminPlansPage() {
  return <PlansView />;
}

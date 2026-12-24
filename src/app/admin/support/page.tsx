import type { Metadata } from "next";
import { SupportView } from "@/components/admin/views/support";

export const metadata: Metadata = {
  title: "Admin · Support inbox",
  description: "Customer tickets.",
  robots: { index: false, follow: false },
};

export default function AdminSupportPage() {
  return <SupportView />;
}

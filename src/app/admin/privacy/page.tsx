import type { Metadata } from "next";
import { PrivacyView } from "@/components/admin/views/privacy";

export const metadata: Metadata = {
  title: "Admin · Privacy requests",
  description: "Opt-outs, access and deletion requests.",
  robots: { index: false, follow: false },
};

export default function AdminPrivacyPage() {
  return <PrivacyView />;
}

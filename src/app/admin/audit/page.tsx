import type { Metadata } from "next";
import { AuditView } from "@/components/admin/views/audit";

export const metadata: Metadata = {
  title: "Admin · Audit log",
  description: "Every staff and system action.",
  robots: { index: false, follow: false },
};

export default function AdminAuditPage() {
  return <AuditView />;
}

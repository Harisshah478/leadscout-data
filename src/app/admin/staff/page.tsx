import type { Metadata } from "next";
import { StaffView } from "@/components/admin/views/staff";

export const metadata: Metadata = {
  title: "Admin · Staff & roles",
  description: "Who can do what in this console.",
  robots: { index: false, follow: false },
};

export default function AdminStaffPage() {
  return <StaffView />;
}

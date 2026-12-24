import type { Metadata } from "next";
import { OverviewView } from "@/components/admin/views/overview";

export const metadata: Metadata = {
  title: "Admin · Overview",
  description: "Platform health at a glance.",
  robots: { index: false, follow: false },
};

export default function AdminOverviewPage() {
  return <OverviewView />;
}

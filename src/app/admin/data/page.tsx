import type { Metadata } from "next";
import { DataView } from "@/components/admin/views/data";

export const metadata: Metadata = {
  title: "Admin · Data quality",
  description: "Sources, freshness, accuracy and coverage.",
  robots: { index: false, follow: false },
};

export default function AdminDataPage() {
  return <DataView />;
}

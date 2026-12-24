import type { Metadata } from "next";
import { SettingsView } from "@/components/admin/views/settings";

export const metadata: Metadata = {
  title: "Admin · Platform settings",
  description: "Business rules and feature switches.",
  robots: { index: false, follow: false },
};

export default function AdminSettingsPage() {
  return <SettingsView />;
}

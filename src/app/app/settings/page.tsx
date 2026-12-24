import type { Metadata } from "next";
import { SettingsView } from "@/components/app/views/settings";

export const metadata: Metadata = {
  title: "Settings",
  description: "Profile, workspace, notifications, security and privacy settings.",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return <SettingsView />;
}

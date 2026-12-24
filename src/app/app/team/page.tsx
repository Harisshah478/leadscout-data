import type { Metadata } from "next";
import { TeamView } from "@/components/app/views/team";

export const metadata: Metadata = {
  title: "Team",
  description: "Invite people, set roles and manage monthly credit caps.",
  robots: { index: false, follow: false },
};

export default function TeamPage() {
  return <TeamView />;
}

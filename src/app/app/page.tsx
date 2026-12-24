import type { Metadata } from "next";
import { HomeView } from "@/components/app/views/home";

export const metadata: Metadata = {
  title: "Home",
  description: "Your workspace overview: credits, recent activity and next steps.",
  robots: { index: false, follow: false },
};

export default function HomePage() {
  return <HomeView />;
}

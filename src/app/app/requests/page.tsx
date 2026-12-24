import type { Metadata } from "next";
import { RequestsView } from "@/components/app/views/requests";

export const metadata: Metadata = {
  title: "Done-for-you lists",
  description: "Tell us who you need and our team sources and verifies the list for you.",
  robots: { index: false, follow: false },
};

export default function RequestsPage() {
  return <RequestsView />;
}

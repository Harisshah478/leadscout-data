import type { Metadata } from "next";
import { ListsView } from "@/components/app/views/lists";

export const metadata: Metadata = {
  title: "Lists",
  description: "Group contacts for campaigns and export them whenever you like.",
  robots: { index: false, follow: false },
};

export default function ListsPage() {
  return <ListsView />;
}

import type { Metadata } from "next";
import { SearchView } from "@/components/app/views/search";

export const metadata: Metadata = {
  title: "Find people",
  description: "Preview verified B2B contacts free — spend credits only to unlock contact details.",
  robots: { index: false, follow: false },
};

export default function SearchPage() {
  return <SearchView />;
}

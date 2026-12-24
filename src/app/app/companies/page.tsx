import type { Metadata } from "next";
import { CompaniesView } from "@/components/app/views/companies";

export const metadata: Metadata = {
  title: "Find companies",
  description: "Browse verified company accounts and the decision makers inside each one.",
  robots: { index: false, follow: false },
};

export default function CompaniesPage() {
  return <CompaniesView />;
}

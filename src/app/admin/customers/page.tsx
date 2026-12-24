import type { Metadata } from "next";
import { CustomersView } from "@/components/admin/views/customers";

export const metadata: Metadata = {
  title: "Admin · Customers",
  description: "Every workspace on LeadScout.",
  robots: { index: false, follow: false },
};

export default function AdminCustomersPage() {
  return <CustomersView />;
}

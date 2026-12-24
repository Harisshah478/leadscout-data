import type { Metadata } from "next";
import { RequestsView } from "@/components/admin/views/requests";

export const metadata: Metadata = {
  title: "Admin · Fulfilment queue",
  description: "Custom list orders from customers.",
  robots: { index: false, follow: false },
};

export default function AdminRequestsPage() {
  return <RequestsView />;
}

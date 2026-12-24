import type { Metadata } from "next";
import { OrdersView } from "@/components/admin/views/orders";

export const metadata: Metadata = {
  title: "Admin · Payments",
  description: "Subscriptions, credit packs and done-for-you orders.",
  robots: { index: false, follow: false },
};

export default function AdminOrdersPage() {
  return <OrdersView />;
}

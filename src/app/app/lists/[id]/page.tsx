import type { Metadata } from "next";
import { connection } from "next/server";
import { ListDetailRoute } from "@/components/app/views/lists";

export const instant = false;

export const metadata: Metadata = {
  title: "List",
  description: "Contacts saved in a list.",
  robots: { index: false, follow: false },
};

export default async function ListDetailPage() {
  await connection();
  return <ListDetailRoute />;
}

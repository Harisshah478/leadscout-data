import type { Metadata } from "next";
import { UsersView } from "@/components/admin/views/users";

export const metadata: Metadata = {
  title: "Admin · Users",
  description: "Everyone with a login, across all workspaces.",
  robots: { index: false, follow: false },
};

export default function AdminUsersPage() {
  return <UsersView />;
}

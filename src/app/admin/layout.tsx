import type { ReactNode } from "react";
import { AdminChrome } from "@/components/admin/admin-chrome";

/** The staff console chrome. Pages under `/admin` keep their own metadata. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminChrome>{children}</AdminChrome>;
}

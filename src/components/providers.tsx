"use client";

import type { ReactNode } from "react";
import { ToastProvider } from "@/components/overlays/toast";

/** Client-side providers shared by every route. */
export function Providers({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

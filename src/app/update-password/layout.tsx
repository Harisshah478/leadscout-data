import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthAside, AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Set a new password",
  description: "Choose a new password for your LeadScout account.",
  robots: { index: false, follow: false },
};

export default function UpdatePasswordLayout({ children }: { children: ReactNode }) {
  return (
    <AuthShell
      aside={
        <AuthAside
          title="Almost back in."
          ticks={[
            "The link works once and expires after 30 minutes",
            "Your credits, lists and searches stay as they are",
            "Pick a password only you know",
          ]}
        />
      }
    >
      {children}
    </AuthShell>
  );
}

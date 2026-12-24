import type { Metadata } from "next";
import { AuthAside, AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Reset your LeadScout password.",
  robots: { index: false, follow: true },
};

export default function ForgotPage() {
  return (
    <AuthShell
      aside={
        <AuthAside
          title="Back in under a minute."
          ticks={[
            "The link works once and expires after 30 minutes",
            "Your credits, lists and searches stay as they are",
            "No email? Check spam, or contact us",
          ]}
        />
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { AuthAside, AuthShell } from "@/components/auth/auth-shell";
import { SignupWizard } from "@/components/auth/signup-wizard";

export const metadata: Metadata = {
  title: "Create your free account",
  description: "Create a free LeadScout account with 100 credits. No card required.",
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <AuthShell
      aside={
        <AuthAside
          title="Find your next client in the US or UK."
          ticks={[
            "100 free credits, enough for 100 full contacts",
            "Email status and source on every record",
            "Bounced emails credited back",
            "Pay in PKR: JazzCash, Easypaisa or bank transfer",
          ]}
        />
      }
    >
      <SignupWizard />
    </AuthShell>
  );
}

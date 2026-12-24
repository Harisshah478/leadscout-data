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
          title="Join teams finding buyers the global tools miss."
          ticks={[
            "100 free credits, enough for 100 full contacts",
            "Verified date and source on every record",
            "Bounced emails credited back",
            "Pay in PKR: JazzCash, Easypaisa or card",
          ]}
          extra={
            <div
              className="shot"
              style={{
                background: "rgba(255,255,255,.04)",
                borderColor: "rgba(255,255,255,.1)",
                boxShadow: "none",
                color: "#c4d2e3",
              }}
            >
              <span className="slot">Sample quote</span>
              <p style={{ color: "#fff", fontSize: 15 }}>
                “Replace with a real customer quote about time saved or meetings booked.”
              </p>
              <span>Customer name, Company</span>
            </div>
          }
        />
      }
    >
      <SignupWizard />
    </AuthShell>
  );
}

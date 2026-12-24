import type { Metadata } from "next";
import { AuthAside, AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your LeadScout workspace.",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <AuthShell
      aside={
        <AuthAside
          title="Pick up where you left off."
          ticks={[
            "Your saved searches and lists",
            "Job-change alerts on saved contacts",
            "Team credit usage at a glance",
          ]}
        />
      }
    >
      <LoginForm />
    </AuthShell>
  );
}

import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, Logo } from "@/components/ui/icon";

export function AuthBrand() {
  return (
    <Link className="brand" href="/">
      <Logo />
      LeadScout
    </Link>
  );
}

/** The dark right-hand column shared by log in, sign up and reset password. */
export function AuthAside({
  title,
  ticks,
  extra,
}: {
  title: string;
  ticks: readonly string[];
  extra?: ReactNode;
}) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="ticks">
        {ticks.map((t) => (
          <li key={t}>
            <Icon name="check" />
            {t}
          </li>
        ))}
      </ul>
      {extra}
    </>
  );
}

export function AuthShell({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="auth">
      <main className="auth__form" id="main">
        {children}
      </main>
      <aside className="auth__aside">{aside}</aside>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon, Logo } from "@/components/ui/icon";
import { useSignedIn } from "@/lib/use-signed-in";
import { useTheme } from "@/stores/theme";

const NAV: [label: string, slug: string][] = [
  ["Product", "product"],
  ["Data", "data"],
  ["Pricing", "pricing"],
  ["Trust", "trust"],
  ["FAQ", "faq"],
];

function hrefFor(slug: string, pathname: string) {
  if (slug === "pricing") return "/pricing";
  // the pricing page carries its own billing FAQ section
  if (slug === "faq" && pathname === "/pricing") return "#faq";
  return pathname === "/" ? `#${slug}` : `/#${slug}`;
}

function subscribeScroll(cb: () => void) {
  addEventListener("scroll", cb, { passive: true });
  return () => removeEventListener("scroll", cb);
}

export function SiteHeader() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const { theme, init, toggle } = useTheme();
  const signedIn = useSignedIn();
  const [menuOpen, setMenuOpen] = useState(false);

  const scrolled = useSyncExternalStore(
    subscribeScroll,
    () => scrollY > 8,
    () => false,
  );

  useEffect(() => {
    init();
  }, [init]);

  const links = NAV.map(([label, slug]) => (
    <Link
      key={slug}
      href={hrefFor(slug, pathname)}
      aria-current={slug === "pricing" && pathname === "/pricing" ? "page" : undefined}
    >
      {label}
    </Link>
  ));

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      {onHome && (
        <div className="announce">
          <b>New:</b> pay in PKR with JazzCash, Easypaisa or bank transfer. Every account starts
          with 100 free credits.
          {signedIn ? (
            <Link href="/app">Open workspace →</Link>
          ) : (
            <Link href="/signup">Claim yours →</Link>
          )}
        </div>
      )}

      <header className={scrolled ? "snav is-scrolled" : "snav"}>
        <div className="wrap snav__in">
          <Link className="brand" href="/" aria-label="LeadScout home">
            <Logo />
            LeadScout
          </Link>
          <nav className="snav__links" aria-label="Main">
            {links}
          </nav>
          <div className="snav__cta">
            <button
              className="btn btn--ghost btn--icon"
              type="button"
              onClick={toggle}
              aria-label="Switch colour theme"
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
            {signedIn ? (
              <Link className="btn btn--primary" href="/app">
                Open workspace
              </Link>
            ) : (
              <>
                <Link className="btn btn--ghost hide-sm" href="/login">
                  Log in
                </Link>
                <Link className="btn btn--primary" href="/signup">
                  Start free
                </Link>
              </>
            )}
            <button
              className="btn btn--ghost btn--icon snav__toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mnav"
              aria-label="Open menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <Icon name={menuOpen ? "x" : "menu"} />
            </button>
          </div>
        </div>
        <nav className={menuOpen ? "mnav is-open" : "mnav"} id="mnav" aria-label="Mobile">
          {links}
          <Link href={signedIn ? "/app" : "/login"} onClick={() => setMenuOpen(false)}>
            {signedIn ? "Open workspace" : "Log in"}
          </Link>
        </nav>
      </header>
    </>
  );
}

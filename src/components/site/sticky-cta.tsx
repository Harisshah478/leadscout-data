"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useSignedIn } from "@/lib/use-signed-in";

function subscribeScroll(cb: () => void) {
  addEventListener("scroll", cb, { passive: true });
  return () => removeEventListener("scroll", cb);
}

/** Mobile-only bottom bar that slides in once the hero is scrolled past. */
export function StickyCta() {
  const pathname = usePathname();
  const signedIn = useSignedIn();
  const on = useSyncExternalStore(
    subscribeScroll,
    () => scrollY > 640,
    () => false,
  );

  return (
    <div className={on ? "sticky-cta is-on" : "sticky-cta"}>
      {signedIn ? (
        <Link className="btn btn--primary" href="/app">
          Open workspace
        </Link>
      ) : (
        <Link className="btn btn--primary" href="/signup">
          {pathname === "/pricing" ? "Start free, no card" : "Get 100 free contacts"}
        </Link>
      )}
    </div>
  );
}

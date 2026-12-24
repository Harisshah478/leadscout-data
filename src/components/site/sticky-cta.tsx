"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

function subscribeScroll(cb: () => void) {
  addEventListener("scroll", cb, { passive: true });
  return () => removeEventListener("scroll", cb);
}

/** Mobile-only bottom bar that slides in once the hero is scrolled past. */
export function StickyCta() {
  const pathname = usePathname();
  const on = useSyncExternalStore(
    subscribeScroll,
    () => scrollY > 640,
    () => false,
  );

  return (
    <div className={on ? "sticky-cta is-on" : "sticky-cta"}>
      <Link className="btn btn--primary" href="/signup">
        {pathname === "/pricing" ? "Start free, no card" : "Get 100 free contacts"}
      </Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { GA_ID, isTracked, loadAnalytics, setTracking } from "@/lib/analytics";

const KEY = "ls-analytics";
const listeners = new Set<() => void>();
let answer: string | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? answer ?? "";
  } catch {
    return answer ?? "";
  }
}

function save(value: "yes" | "no") {
  answer = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Storage is blocked: the answer lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

/** Asks once before loading Google Analytics. */
export function AnalyticsNotice() {
  const tracked = isTracked(usePathname());
  const choice = useSyncExternalStore(subscribe, read, () => "pending");

  useEffect(() => {
    if (!GA_ID) return;
    setTracking(tracked && choice === "yes");
    if (tracked && choice === "yes") loadAnalytics();
  }, [tracked, choice]);

  if (!GA_ID || !tracked || choice !== "") return null;
  return (
    <section className="consent" aria-label="Analytics choice">
      <p>
        Can we count this visit with Google Analytics? It shows us which pages and posts work.{" "}
        <Link href="/cookies">Details</Link>
      </p>
      <div className="consent__act">
        <button className="btn btn--secondary btn--sm" type="button" onClick={() => save("no")}>
          No thanks
        </button>
        <button className="btn btn--secondary btn--sm" type="button" onClick={() => save("yes")}>
          Allow
        </button>
      </div>
    </section>
  );
}

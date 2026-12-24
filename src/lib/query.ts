"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

/** Reads a query parameter without making the route dynamic under cacheComponents. */
export function useSearchParam(name: string): string {
  const get = () => new URLSearchParams(window.location.search).get(name) ?? "";
  return useSyncExternalStore(subscribe, get, () => "");
}

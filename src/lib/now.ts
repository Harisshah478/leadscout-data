"use client";

import { useSyncExternalStore } from "react";

let clientNow = 0;

function subscribe(cb: () => void) {
  clientNow = Date.now();
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

function getSnapshot() {
  return clientNow;
}

function getServerSnapshot() {
  return 0;
}

export function useClientNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

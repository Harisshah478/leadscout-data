"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let client: SupabaseClient | null | undefined;

/** Lazy browser singleton; returns `null` when Supabase env vars are missing. */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const config = getSupabaseConfig();
  if (!config) {
    client = null;
    return null;
  }
  client = createBrowserClient(config.url, config.key);
  return client;
}

/** Drops the cached client (used by tests and on sign-out). */
export function resetSupabaseBrowserClient(): void {
  client = undefined;
}

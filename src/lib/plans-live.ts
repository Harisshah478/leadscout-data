"use client";

import { useEffect, useState } from "react";
import { fallbackStoredPlans, storedPlans, type StoredPlan } from "./plans";
import { getSupabaseBrowserClient } from "./supabase/client";

/** Published plans from `public.plans`, falling back to the bundled catalogue offline. */
export function useLivePlans(): StoredPlan[] {
  const [live, setLive] = useState<StoredPlan[] | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let alive = true;
    void supabase
      .from("plans")
      .select("id,name,price_pkr,price_usd,credits,is_live,extra")
      .then(({ data, error }) => {
        if (!alive || error || !data) return;
        const mapped = storedPlans(data);
        if (mapped.length) setLive(mapped.filter((p) => p.live));
      });
    return () => {
      alive = false;
    };
  }, []);

  return live ?? fallbackStoredPlans();
}

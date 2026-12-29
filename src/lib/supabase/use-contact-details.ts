"use client";

import { useEffect, useState } from "react";
import { useWorkspace } from "@/stores/workspace";
import type { Person } from "@/lib/types";
import { withContactDetails } from "./queries";

/** Fills in contact details for rows the user has unlocked, including just now. */
export function useContactDetails(rows: Person[]): Person[] {
  const unlocked = useWorkspace((s) => s.unlocked);
  const [details, setDetails] = useState<Record<string, Person>>({});

  const missing = rows.filter((p) => unlocked[p.id] && !p.email && !details[p.id]);
  const missingKey = missing.map((p) => p.id).join(",");

  useEffect(() => {
    if (!missingKey) return;
    let alive = true;
    void withContactDetails(missing).then((res) => {
      if (!alive || res.error) return;
      setDetails((prev) => {
        const next = { ...prev };
        for (const p of res.rows) next[p.id] = p;
        return next;
      });
    });
    return () => {
      alive = false;
    };
    // `missing` is derived from `missingKey`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingKey]);

  return rows.map((p) => {
    const d = details[p.id];
    return d && unlocked[p.id]
      ? { ...p, email: d.email, phone: d.phone, linkedin: d.linkedin }
      : p;
  });
}

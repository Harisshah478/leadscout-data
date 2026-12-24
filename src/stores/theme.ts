"use client";

import { create } from "zustand";

type Theme = "light" | "dark";

interface ThemeState {
  /** `null` until `init()` runs after mount, so SSR and the first client render agree. */
  theme: Theme | null;
  init: () => void;
  toggle: () => void;
}

/**
 * `data-theme` is written by the inline script in the root layout before paint,
 * so this store only mirrors it for React (the sun/moon toggle icon).
 */
export const useTheme = create<ThemeState>((set, get) => ({
  theme: null,

  init: () =>
    set({
      theme: (document.documentElement.getAttribute("data-theme") as Theme | null) ?? "light",
    }),

  toggle: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ls2-theme", next);
    } catch {
      /* private mode */
    }
    set({ theme: next });
  },
}));

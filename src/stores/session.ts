"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * The signed-in demo user. Mirrors `ls2-user` from the prototype — there is no real
 * authentication here, the backend owns that (see README).
 */
export interface User {
  name: string;
  email: string;
  company: string;
  role?: string;
  team?: string;
  plan?: string;
  /** Sign-up wizard extras — carried over from the prototype's `ls2-user` shape. */
  markets?: string[];
  sample?: boolean;
  created?: number;
}

interface SessionState {
  user: User | null;
  /** True once `localStorage` has been read — gate protected UI on this. */
  hydrated: boolean;
  signIn: (user: User) => void;
  signOut: () => void;
}

/** `skipHydration` keeps the server render and the first client render identical. */
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      hydrated: false,
      signIn: (user) => set({ user, hydrated: true }),
      signOut: () => set({ user: null, hydrated: true }),
    }),
    {
      name: "ls2-user",
      skipHydration: true,
      partialize: (s) => ({ user: s.user }),
      // the prototype stored the raw user object; accept both shapes
      migrate: (persisted): Partial<SessionState> => {
        const p = (persisted ?? {}) as Partial<SessionState> & Partial<User>;
        if ("email" in p) return { user: p as unknown as User };
        return { user: p.user ?? null };
      },
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);

/** Read `ls2-user` from `localStorage` — call once from a client effect. */
export function rehydrateSession(): void {
  void useSession.persist.rehydrate();
}

/** Non-hook accessor for imperative call sites (router guards, shell config). */
export const getSession = () => useSession.getState();

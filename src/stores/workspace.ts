"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { data } from "@/lib/sample-data";
import type { TeamMember } from "@/lib/types";

/** `ls2-app` — everything the workspace screen mutates. Ported from `js/app.js`'s `S`. */
export interface List {
  id: string;
  name: string;
  ids: string[];
  created: number;
}

export interface SavedSearch {
  id: string;
  name: string;
  q: string;
  alerts: boolean;
  newCount: number;
}

export interface ExportRec {
  id: string;
  name: string;
  rows: number;
  fmt: string;
  ts: number;
}

export interface ApiKey {
  id: string;
  name: string;
  pre: string;
  created: number;
  last: string;
}

export interface ActivityItem {
  text: string;
  icon: string;
  ts: number;
}

interface WorkspaceState {
  credits: number;
  unlocked: Record<string, number>;
  lists: List[];
  saved: SavedSearch[];
  exports: ExportRec[];
  team: TeamMember[];
  keys: ApiKey[];
  integr: Record<string, boolean>;
  activity: ActivityItem[];
  check: Record<string, boolean>;
  billing: { method: string; annual: boolean };
  bounced: Record<string, number>;
  /** One-shot flag for the free-sample toast on the home screen. */
  sampleNote?: boolean;

  unlock: (ids: string[]) => number;
  addCredits: (amount: number) => void;
  log: (text: string, icon?: string) => void;
  addList: (name: string, ids: string[]) => void;
  removeList: (id: string) => void;
  removeSaved: (id: string) => void;
  toggleIntegr: (key: string) => void;
  setRole: (id: string, role: string) => void;
  removeMember: (id: string) => void;
  stepDone: (key: string, reward?: number) => void;
  markBounced: (id: string) => void;
}

const SEED_UNLOCKED = ["p3", "p9", "p14", "p21", "p5", "p40"];

function defaults(): Omit<
  WorkspaceState,
  | "unlock"
  | "addCredits"
  | "log"
  | "addList"
  | "removeList"
  | "removeSaved"
  | "toggleIntegr"
  | "setRole"
  | "removeMember"
  | "stepDone"
  | "markBounced"
> {
  const unlocked: Record<string, number> = {};
  SEED_UNLOCKED.forEach((id, i) => {
    unlocked[id] = Date.now() - (5 - i) * 864e5;
  });
  return {
    credits: 100,
    unlocked,
    lists: [
      {
        id: "l1",
        name: "Textile buyers — Faisalabad",
        ids: ["p3", "p9", "p14", "p21"],
        created: Date.now() - 6 * 864e5,
      },
      {
        id: "l2",
        name: "Dubai SaaS marketing",
        ids: ["p5", "p40"],
        created: Date.now() - 2 * 864e5,
      },
    ],
    saved: [
      {
        id: "s1",
        name: "HR managers, Islamabad",
        q: "hr manager islamabad",
        alerts: true,
        newCount: 4,
      },
    ],
    exports: [
      {
        id: "e1",
        name: "Textile buyers — Faisalabad",
        rows: 4,
        fmt: "CSV",
        ts: Date.now() - 5 * 864e5,
      },
    ],
    team: data.team,
    keys: [
      {
        id: "k1",
        name: "Production",
        pre: "ls_live_7Hq2",
        created: Date.now() - 30 * 864e5,
        last: "2 hours ago",
      },
    ],
    integr: { sheets: true },
    activity: [],
    check: {},
    billing: { method: "JazzCash", annual: false },
    bounced: {},
  };
}

let seq = 0;
const nextId = (p: string) => `${p}${Date.now().toString(36)}${seq++}`;

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      ...defaults(),

      unlock: (ids) => {
        const st = get();
        const fresh = ids.filter((id) => !st.unlocked[id]);
        if (!fresh.length) return 0;
        if (fresh.length > st.credits) return -1;
        const now = Date.now();
        const unlocked = { ...st.unlocked };
        fresh.forEach((id) => (unlocked[id] = now));
        set({ unlocked, credits: st.credits - fresh.length });
        return fresh.length;
      },

      addCredits: (amount) => set((s) => ({ credits: Math.max(0, s.credits + amount) })),

      log: (text, icon = "bolt") =>
        set((s) => ({ activity: [{ text, icon, ts: Date.now() }, ...s.activity].slice(0, 40) })),

      addList: (name, ids) =>
        set((s) => ({
          lists: [{ id: nextId("l"), name, ids, created: Date.now() }, ...s.lists],
        })),

      removeList: (id) => set((s) => ({ lists: s.lists.filter((l) => l.id !== id) })),

      removeSaved: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id) })),

      toggleIntegr: (key) =>
        set((s) => {
          const integr = { ...s.integr };
          if (integr[key]) delete integr[key];
          else integr[key] = true;
          return { integr };
        }),

      setRole: (id, role) =>
        set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, role } : m)) })),

      removeMember: (id) => set((s) => ({ team: s.team.filter((m) => m.id !== id) })),

      stepDone: (key, reward = 0) => {
        const st = get();
        if (st.check[key]) return;
        set({ check: { ...st.check, [key]: true }, credits: st.credits + reward });
      },

      markBounced: (id) => set((s) => ({ bounced: { ...s.bounced, [id]: Date.now() } })),
    }),
    {
      name: "ls2-app",
      // read lazily so the server render and the first client render match
      skipHydration: true,
      // only data is serialised; actions stay on the store prototype
      partialize: (s) => ({
        credits: s.credits,
        unlocked: s.unlocked,
        lists: s.lists,
        saved: s.saved,
        exports: s.exports,
        team: s.team,
        keys: s.keys,
        integr: s.integr,
        activity: s.activity,
        check: s.check,
        billing: s.billing,
        bounced: s.bounced,
        sampleNote: s.sampleNote,
      }),
    },
  ),
);

export const getWorkspace = () => useWorkspace.getState();

/** Read `ls2-app` from `localStorage` — call once from a client effect. */
export function rehydrateWorkspace(): void {
  void useWorkspace.persist.rehydrate();
}

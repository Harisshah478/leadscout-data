"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { plans } from "@/lib/plans";
import { data } from "@/lib/sample-data";
import type { AuditEntry } from "@/lib/types";

export const STAFF = {
  name: "Haris Shah",
  role: "Super admin",
  email: "owner@leadscout.example",
};

export interface AdminPlan {
  id: string;
  name: string;
  monthly: number;
  credits: number;
  seats: number;
  live: boolean;
}

export interface Coupon {
  code: string;
  off: number;
  uses: number;
  limit: number | null;
  ends: string;
  on: boolean;
}

export interface Flags {
  signupBonus: number;
  bounceDays: number;
  exitOffer: boolean;
  whatsapp: boolean;
  api: boolean;
  maintenance: boolean;
  selfServeRefund: boolean;
  requireMfaStaff: boolean;
}

interface AdminState {
  plans: AdminPlan[];
  coupons: Coupon[];
  flags: Flags;
  audit: AuditEntry[];
  dirty: boolean;
  tick: number;

  record: (what: string, icon?: string) => void;
  bump: () => void;
  updatePlan: (id: string, key: "monthly" | "credits", val: number) => void;
  togglePlanLive: (id: string, live: boolean) => void;
  publishPlans: () => void;
  toggleCoupon: (code: string, on: boolean) => void;
  addCoupon: (c: Coupon) => void;
  setFlag: <K extends keyof Flags>(key: K, val: Flags[K]) => void;
}

function defaults() {
  return {
    plans: plans.map((p) => ({
      id: p.id,
      name: p.name,
      monthly: p.monthly ?? 0,
      credits: p.credits ?? 0,
      seats: p.seats,
      live: true,
    })),
    coupons: [
      { code: "LAUNCH25", off: 25, uses: 38, limit: 200, ends: "31 Jan 2027", on: true },
      { code: "AGENCY10", off: 10, uses: 12, limit: null, ends: "–", on: true },
    ] as Coupon[],
    flags: {
      signupBonus: 100,
      bounceDays: 30,
      exitOffer: true,
      whatsapp: true,
      api: true,
      maintenance: false,
      selfServeRefund: true,
      requireMfaStaff: true,
    } as Flags,
    audit: data.audit.slice(),
  };
}

export const useAdmin = create<AdminState>()(
  persist(
    (set, get) => ({
      ...defaults(),
      dirty: false,
      tick: 0,

      record: (what, icon = "edit") =>
        set((s) => ({
          audit: [{ who: STAFF.name, what, when: "just now", icon }, ...s.audit],
          tick: s.tick + 1,
        })),

      bump: () => set((s) => ({ tick: s.tick + 1 })),

      updatePlan: (id, key, val) =>
        set((s) => ({
          dirty: true,
          plans: s.plans.map((p) => (p.id === id ? { ...p, [key]: val } : p)),
        })),

      togglePlanLive: (id, live) =>
        set((s) => ({
          dirty: true,
          plans: s.plans.map((p) => (p.id === id ? { ...p, live } : p)),
        })),

      publishPlans: () => {
        get().record("published pricing changes", "tag");
        set({ dirty: false });
      },

      toggleCoupon: (code, on) => {
        set((s) => ({
          coupons: s.coupons.map((c) => (c.code === code ? { ...c, on } : c)),
        }));
        get().record(`${on ? "enabled" : "disabled"} coupon ${code}`, "gift");
      },

      addCoupon: (c) => {
        set((s) => ({ coupons: [c, ...s.coupons] }));
        get().record(`created coupon ${c.code}`, "gift");
      },

      setFlag: (key, val) => {
        set((s) => ({ flags: { ...s.flags, [key]: val } }));
        const text =
          typeof val === "boolean"
            ? `${val ? "enabled" : "disabled"} ${key}`
            : `set ${key} to ${val}`;
        get().record(text, typeof val === "boolean" ? "toggle" : "gift");
      },
    }),
    {
      name: "ls2-admin",
      skipHydration: true,
      partialize: (s) => ({
        plans: s.plans,
        coupons: s.coupons,
        flags: s.flags,
        audit: s.audit,
      }),
    },
  ),
);

export function rehydrateAdmin(): void {
  void useAdmin.persist.rehydrate();
}

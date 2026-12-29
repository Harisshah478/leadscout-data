"use client";

import { create } from "zustand";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface WorkspaceSettings {
  timezone?: string;
  format?: string;
  bulkWarn?: boolean;
  skipUnlocked?: boolean;
  notifications?: boolean[];
  integrations?: string[];
  tax?: { legal?: string; ntn?: string; address?: string };
}

/** The signed-in Supabase user, enriched with profile/org fields for the UI. */
export interface User {
  id?: string;
  orgId?: string;
  isAdmin?: boolean;
  name: string;
  email: string;
  company: string;
  role?: string;
  team?: string;
  plan?: string;
  /** Sign-up wizard extras. */
  markets?: string[];
  sample?: boolean;
  created?: number;
  settings?: WorkspaceSettings;
}

function parseSettings(extra: unknown): WorkspaceSettings | undefined {
  if (!extra || typeof extra !== "object") return undefined;
  const raw = (extra as Record<string, unknown>).settings;
  return raw && typeof raw === "object" ? (raw as WorkspaceSettings) : undefined;
}

interface SessionState {
  user: User | null;
  /** True once the first Supabase session lookup has completed. */
  hydrated: boolean;
  loading: boolean;
  loadError: string | null;
  loadSession: () => Promise<void>;
  signIn: (user: User) => void;
  signOut: () => Promise<void>;
}

let inflight: Promise<void> | null = null;

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export const useSession = create<SessionState>()((set) => ({
  user: null,
  hydrated: false,
  loading: false,
  loadError: null,

  loadSession: async () => {
    if (inflight) return inflight;
    inflight = (async () => {
      set({ loading: true });
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        set({
          user: null,
          hydrated: true,
          loading: false,
          loadError: "Supabase is not configured.",
        });
        return;
      }
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        const authUser = authData.user;
        if (authError || !authUser) {
          set({ user: null, hydrated: true, loading: false, loadError: null });
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("id,name,email,role,org_id,status,created_at")
          .eq("id", authUser.id)
          .maybeSingle();

        if (profile?.status && profile.status !== "Active") {
          try {
            await supabase.auth.signOut({ scope: "local" });
          } catch {
            // The redirect still blocks the locked account.
          }
          set({ user: null, hydrated: true, loading: false, loadError: "locked" });
          return;
        }

        const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
        const orgIdFromProfile = str(profile?.org_id);
        let org: Record<string, unknown> | null = null;
        if (orgIdFromProfile) {
          const { data } = await supabase
            .from("orgs")
            .select("id,name,owner,plan,credits,extra")
            .eq("id", orgIdFromProfile)
            .maybeSingle();
          org = (data as Record<string, unknown> | null) ?? null;
        }
        if (!org) {
          const { data } = await supabase
            .from("orgs")
            .select("id,name,owner,plan,credits,extra")
            .eq("owner_id", authUser.id)
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle();
          org = (data as Record<string, unknown> | null) ?? null;
        }

        const email = str(profile?.email) || authUser.email || "";
        const name =
          str(profile?.name) || str(meta.name) || str(meta.full_name) || email.split("@")[0] || "User";
        const company =
          str(org?.name) || str(meta.company) || `${name.split(" ")[0] || "Your"}'s workspace`;
        const plan = str(org?.plan) || "free";

        const user: User = {
          id: authUser.id,
          orgId: str(profile?.org_id) || str(org?.id) || undefined,
          isAdmin: profile?.role === "admin",
          name,
          email,
          company,
          role: str(meta.role) || undefined,
          team: str(meta.team) || undefined,
          plan,
          markets: Array.isArray(meta.markets) ? meta.markets.map((m) => String(m)) : undefined,
          sample: Boolean(meta.sample),
          created: new Date(profile?.created_at ?? authUser.created_at ?? Date.now()).getTime(),
          settings: parseSettings(org?.extra),
        };
        set({ user, hydrated: true, loading: false, loadError: null });
      } catch {
        set({
          user: null,
          hydrated: true,
          loading: false,
          loadError: "Could not load your session.",
        });
      }
    })();
    try {
      await inflight;
    } finally {
      inflight = null;
    }
  },

  signIn: (user) => set({ user, hydrated: true, loadError: null }),

  signOut: async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Clear local state even if the auth server is unreachable.
      }
    }
    try {
      localStorage.removeItem("ls2-user");
    } catch {
      // private mode
    }
    set({ user: null, hydrated: true, loadError: null });
  },
}));

/** Trigger a Supabase session load. Safe to call from client effects. */
export function rehydrateSession(): void {
  void useSession.getState().loadSession();
}

/** Non-hook accessor for imperative call sites. */
export const getSession = () => useSession.getState();

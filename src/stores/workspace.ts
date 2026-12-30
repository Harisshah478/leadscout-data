"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage, text } from "@/lib/supabase/queries";
import type { TeamMember } from "@/lib/types";
import { useSession } from "./session";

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

type Row = Record<string, unknown>;

interface WorkspaceState {
  userId: string | null;
  loaded: boolean;
  loading: boolean;
  loadError: string | null;

  credits: number;
  unlocked: Record<string, number>;
  lists: List[];
  saved: SavedSearch[];
  exports: ExportRec[];
  activity: ActivityItem[];

  // Local-only UI preferences / prototype-only helpers.
  team: TeamMember[];
  keys: ApiKey[];
  integr: Record<string, boolean>;
  check: Record<string, boolean>;
  billing: { method: string; annual: boolean };
  bounced: Record<string, number>;
  sampleNote?: boolean;

  load: (userId: string) => Promise<void>;
  reset: () => void;
  resetLive: () => void;

  unlock: (ids: string[]) => Promise<number>;
  reportBounce: (personId: string) => Promise<"ok" | "already" | "error">;
  log: (text: string, icon?: string) => void;

  addList: (name: string, ids?: string[]) => Promise<string | null>;
  removeList: (id: string) => Promise<List | null>;
  restoreList: (list: List) => Promise<void>;
  renameList: (id: string, name: string) => Promise<boolean>;
  addListItems: (listId: string, ids: string[]) => Promise<number>;
  removeListItem: (listId: string, personId: string) => Promise<boolean>;
  restoreListItem: (listId: string, personId: string, at?: number) => Promise<void>;

  addSaved: (input: { name: string; q: string; alerts: boolean }) => Promise<string | null>;
  removeSaved: (id: string) => Promise<SavedSearch | null>;
  restoreSaved: (item: SavedSearch) => Promise<void>;

  addExport: (input: { name: string; rows: number; fmt: string }) => Promise<string | null>;

  addTeamMembers: (
    rows: { name: string; email: string; role: string; cap: number | null }[],
  ) => Promise<TeamMember[] | null>;
  setRole: (id: string, role: string) => Promise<boolean>;
  setCap: (id: string, cap: number | null) => Promise<boolean>;
  removeMember: (id: string) => Promise<TeamMember | null>;
  restoreMember: (member: TeamMember) => Promise<void>;

  toggleIntegr: (key: string) => void;
  stepDone: (key: string) => Promise<{ reward: number; claimed: boolean } | null>;
}

const LIVE_DEFAULTS = {
  credits: 0,
  unlocked: {} as Record<string, number>,
  lists: [] as List[],
  saved: [] as SavedSearch[],
  exports: [] as ExportRec[],
  activity: [] as ActivityItem[],
  team: [] as TeamMember[],
  check: {} as Record<string, boolean>,
  bounced: {} as Record<string, number>,
};

const CHECK_KEYS = ["search", "unlock", "list", "export", "invite", "integrate"] as const;

function checklistFrom(extra: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!extra || typeof extra !== "object") return out;
  const raw = (extra as Row).checklist;
  if (!raw || typeof raw !== "object") return out;
  for (const key of CHECK_KEYS) {
    if ((raw as Row)[key] === true) out[key] = true;
  }
  return out;
}

function mapTeamMember(row: Row): TeamMember {
  const capRaw = row.cap;
  const cap =
    capRaw === null || capRaw === undefined || capRaw === ""
      ? null
      : Number.isFinite(Number(capRaw))
        ? Number(capRaw)
        : null;
  return {
    id: text(row.id),
    name: text(row.name) || text(row.email) || "Teammate",
    email: text(row.email),
    role: text(row.role, "Member"),
    cap,
    used: Number(row.used) || 0,
    last: Number(row.last) || 0,
    status: text(row.status, "Invited"),
  };
}

function uiDefaults() {
  return {
    keys: [] as ApiKey[],
    integr: {} as Record<string, boolean>,
    billing: { method: "JazzCash", annual: false },
    sampleNote: undefined as boolean | undefined,
  };
}

let seq = 0;
function nextId(prefix: string): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
    }
  } catch {
    // fall through
  }
  return `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}`;
}

function parseTs(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Date.parse(text(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

let loadInflight: Promise<void> | null = null;
let rehydrateInflight: Promise<void> | null = null;
let loadedFor: string | null = null;

/** Waits for hydration/load and returns the signed-in user id for writes. */
async function workspaceUserId(): Promise<string | null> {
  if (rehydrateInflight) await rehydrateInflight.catch(() => {});
  if (loadInflight) await loadInflight.catch(() => {});
  const state = useWorkspace.getState();
  let uid = state.userId ?? useSession.getState().user?.id ?? null;
  if (!uid) return null;
  if (!state.loaded || loadedFor !== uid) {
    await state.load(uid);
    uid = useWorkspace.getState().userId ?? uid;
  }
  return uid;
}

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      userId: null,
      loaded: false,
      loading: false,
      loadError: null,
      ...LIVE_DEFAULTS,
      ...uiDefaults(),

      load: async (userId) => {
        if (loadInflight) await loadInflight;
        if (loadedFor === userId && get().loaded) return;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          set({ loadError: "Supabase is not configured.", loaded: true, loading: false });
          return;
        }

        loadInflight = (async () => {
          set({ loading: true, loadError: null, userId });
          try {
            const [orgRes, listsRes, unlocksRes, savedRes, exportsRes, auditRes, teamRes] =
              await Promise.all([
                supabase
                  .from("orgs")
                  .select("credits,extra")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: true })
                  .limit(1)
                  .maybeSingle(),
                supabase
                  .from("lists")
                  .select("id,name,created_at")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: false }),
                supabase
                  .from("unlocks")
                  .select("person_id,at,extra")
                  .eq("owner_id", userId)
                  .order("at", { ascending: true }),
                supabase
                  .from("saved_searches")
                  .select("id,name,q,alerts,new_count")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: false }),
                supabase
                  .from("exports")
                  .select("id,name,rows,fmt,ts,created_at")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: false }),
                supabase
                  .from("audit_log")
                  .select("what,icon,created_at")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: false })
                  .limit(40),
                supabase
                  .from("team_members")
                  .select("id,name,email,role,cap,used,last,status")
                  .eq("owner_id", userId)
                  .order("created_at", { ascending: true }),
              ]);

            const listRows = ((listsRes.data ?? []) as Row[]).map((row) => ({
              id: text(row.id),
              name: text(row.name) || "Untitled list",
              ids: [] as string[],
              created: parseTs(row.created_at, Date.now()),
            }));

            const itemsByList = new Map<string, string[]>();
            if (listRows.length) {
              const { data: itemRows, error: itemError } = await supabase
                .from("list_items")
                .select("list_id,person_id,created_at")
                .in(
                  "list_id",
                  listRows.map((l) => l.id),
                )
                .order("created_at", { ascending: true });
              if (!itemError) {
                for (const item of (itemRows ?? []) as Row[]) {
                  const listId = text(item.list_id);
                  const personId = text(item.person_id);
                  if (!listId || !personId) continue;
                  const arr = itemsByList.get(listId) ?? [];
                  if (!arr.includes(personId)) arr.push(personId);
                  itemsByList.set(listId, arr);
                }
              }
            }
            const lists = listRows.map((l) => ({ ...l, ids: itemsByList.get(l.id) ?? [] }));

            const unlocked: Record<string, number> = {};
            const bounced: Record<string, number> = {};
            for (const row of (unlocksRes.data ?? []) as Row[]) {
              const personId = text(row.person_id);
              if (!personId) continue;
              const at = Number(row.at) || Date.now();
              unlocked[personId] = at;
              const extra = row.extra as Row | null;
              if (extra && extra.bounced === true) {
                bounced[personId] = Number(extra.bounced_at) || at;
              }
            }

            const saved: SavedSearch[] = ((savedRes.data ?? []) as Row[]).map((row) => ({
              id: text(row.id),
              name: text(row.name) || "Saved search",
              q: text(row.q),
              alerts: Boolean(row.alerts),
              newCount: Number(row.new_count) || 0,
            }));

            const now = Date.now();
            const exports: ExportRec[] = ((exportsRes.data ?? []) as Row[]).map((row) => ({
              id: text(row.id),
              name: text(row.name) || "Export",
              rows: Number(row.rows) || 0,
              fmt: text(row.fmt, "CSV"),
              ts: row.ts ? Number(row.ts) : parseTs(row.created_at, now),
            }));

            const activity: ActivityItem[] = ((auditRes.data ?? []) as Row[]).map((row) => ({
              text: text(row.what),
              icon: text(row.icon, "bolt"),
              ts: parseTs(row.created_at, now),
            }));

            const team: TeamMember[] = ((teamRes.data ?? []) as Row[])
              .map(mapTeamMember)
              .filter((m) => m.id);
            const orgRow = (orgRes.data ?? null) as Row | null;
            const check = checklistFrom(orgRow?.extra);

            if (useSession.getState().user?.id !== userId) return;

            loadedFor = userId;
            set({
              userId,
              credits: Number(orgRow?.credits) || 0,
              lists,
              unlocked,
              saved,
              exports,
              activity,
              team,
              check,
              bounced,
              loaded: true,
              loading: false,
              loadError: null,
            });
          } catch (error) {
            if (useSession.getState().user?.id === userId) {
              set({ loading: false, loaded: true, loadError: errorMessage(error) });
            }
          }
        })();
        try {
          await loadInflight;
        } finally {
          loadInflight = null;
        }
      },

      resetLive: () => {
        loadedFor = null;
        set({ userId: null, loaded: false, loading: false, loadError: null, ...LIVE_DEFAULTS });
      },

      reset: () => {
        loadedFor = null;
        set({
          userId: null,
          loaded: false,
          loading: false,
          loadError: null,
          ...LIVE_DEFAULTS,
          ...uiDefaults(),
        });
      },

      unlock: async (ids) => {
        const st = get();
        const fresh = ids.filter((id) => id && !st.unlocked[id]);
        if (!fresh.length) return 0;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return -2;
        const { data, error } = await supabase.rpc("unlock_people", { p_ids: fresh });
        if (error) {
          const detail = `${error.details ?? ""} ${error.message ?? ""}`.toLowerCase();
          if (detail.includes("insufficient_credits") || detail.includes("not enough credits")) {
            return -1;
          }
          return -2;
        }
        const result = (data ?? {}) as Row;
        const unlockedIds = Array.isArray(result.unlocked)
          ? result.unlocked.map((v) => text(v)).filter(Boolean)
          : fresh;
        const credits =
          typeof result.credits === "number" ? result.credits : typeof result.credits === "string" ? Number(result.credits) : null;
        const now = Date.now();
        const unlocked = { ...get().unlocked };
        for (const id of unlockedIds) {
          if (!unlocked[id]) unlocked[id] = now;
        }
        set({
          unlocked,
          credits: credits !== null && Number.isFinite(credits) ? credits : get().credits,
        });
        return unlockedIds.length;
      },

      reportBounce: async (personId) => {
        if (!personId) return "error";
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return "error";
        const { data, error } = await supabase.rpc("report_bounce", { p_person_id: personId });
        if (error) return "error";
        const result = (data ?? {}) as Row;
        const credits = Number(result.credits);
        const already = result.already === true;
        set((s) => ({
          credits: Number.isFinite(credits) ? credits : s.credits,
          bounced: already ? s.bounced : { ...s.bounced, [personId]: Date.now() },
        }));
        return already ? "already" : "ok";
      },

      log: (message, icon = "bolt") => {
        const ts = Date.now();
        set((s) => ({ activity: [{ text: message, icon, ts }, ...s.activity].slice(0, 40) }));
        const supabase = getSupabaseBrowserClient();
        const userId = get().userId;
        if (!supabase || !userId) return;
        const who = useSession.getState().user?.name || useSession.getState().user?.email || "";
        void supabase
          .from("audit_log")
          .insert({
            who,
            what: message,
            when_at: new Date(ts).toISOString(),
            icon,
            owner_id: userId,
          })
          .then(() => undefined);
      },

      addList: async (name, ids = []) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return null;
        const id = nextId("l");
        const created = Date.now();
        const { error } = await supabase.from("lists").insert({
          id,
          owner_id: userId,
          name: name.slice(0, 80),
          created_at: new Date(created).toISOString(),
        });
        if (error) {
          set({ loadError: errorMessage(error) });
          return null;
        }
        set((s) => ({ lists: [{ id, name: name.slice(0, 80), ids: [], created }, ...s.lists] }));
        if (ids.length) await get().addListItems(id, ids);
        return id;
      },

      removeList: async (id) => {
        const removed = get().lists.find((l) => l.id === id) ?? null;
        if (!removed) return null;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        const { error } = await supabase.from("lists").delete().eq("id", id);
        if (error) {
          set({ loadError: errorMessage(error) });
          return null;
        }
        set((s) => ({ lists: s.lists.filter((l) => l.id !== id) }));
        return removed;
      },

      restoreList: async (list) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return;
        const { error } = await supabase.from("lists").insert({
          id: list.id,
          owner_id: userId,
          name: list.name,
          created_at: new Date(list.created).toISOString(),
        });
        if (error) return;
        if (list.ids.length) {
          const rows = list.ids.map((personId, i) => ({
            id: nextId("li"),
            list_id: list.id,
            person_id: personId,
            created_at: new Date(list.created + i).toISOString(),
          }));
          await supabase.from("list_items").insert(rows);
        }
        set((s) => {
          if (s.lists.some((l) => l.id === list.id)) return {};
          return { lists: [list, ...s.lists].sort((a, b) => b.created - a.created) };
        });
      },

      renameList: async (id, name) => {
        const clean = name.trim().slice(0, 80);
        if (!clean) return false;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return false;
        const { error } = await supabase
          .from("lists")
          .update({ name: clean, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) return false;
        set((s) => ({ lists: s.lists.map((l) => (l.id === id ? { ...l, name: clean } : l)) }));
        return true;
      },

      addListItems: async (listId, ids) => {
        const target = get().lists.find((l) => l.id === listId);
        if (!target) return -1;
        const fresh: string[] = [];
        for (const id of ids) {
          if (id && !target.ids.includes(id) && !fresh.includes(id)) fresh.push(id);
        }
        if (!fresh.length) return 0;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return -1;
        const { error } = await supabase.from("list_items").insert(
          fresh.map((personId) => ({
            id: nextId("li"),
            list_id: listId,
            person_id: personId,
          })),
        );
        if (error) {
          set({ loadError: errorMessage(error) });
          return -1;
        }
        set((s) => ({
          lists: s.lists.map((l) =>
            l.id === listId ? { ...l, ids: [...l.ids, ...fresh.filter((id) => !l.ids.includes(id))] } : l,
          ),
        }));
        return fresh.length;
      },

      removeListItem: async (listId, personId) => {
        const target = get().lists.find((l) => l.id === listId);
        if (!target || !target.ids.includes(personId)) return false;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return false;
        const { error } = await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("person_id", personId);
        if (error) return false;
        set((s) => ({
          lists: s.lists.map((l) =>
            l.id === listId ? { ...l, ids: l.ids.filter((id) => id !== personId) } : l,
          ),
        }));
        return true;
      },

      restoreListItem: async (listId, personId, at) => {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        const { error } = await supabase.from("list_items").insert({
          id: nextId("li"),
          list_id: listId,
          person_id: personId,
        });
        if (error) return;
        set((s) => ({
          lists: s.lists.map((l) => {
            if (l.id !== listId || l.ids.includes(personId)) return l;
            const ids = [...l.ids];
            const index = typeof at === "number" ? Math.max(0, Math.min(at, ids.length)) : ids.length;
            ids.splice(index, 0, personId);
            return { ...l, ids };
          }),
        }));
      },

      addSaved: async ({ name, q, alerts }) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return null;
        const id = nextId("s");
        const cleanName = name.trim().slice(0, 80) || "My search";
        const { error } = await supabase.from("saved_searches").insert({
          id,
          owner_id: userId,
          name: cleanName,
          q,
          alerts,
          new_count: 0,
        });
        if (error) {
          set({ loadError: errorMessage(error) });
          return null;
        }
        set((s) => ({
          saved: [{ id, name: cleanName, q, alerts, newCount: 0 }, ...s.saved],
        }));
        return id;
      },

      removeSaved: async (id) => {
        const removed = get().saved.find((x) => x.id === id) ?? null;
        if (!removed) return null;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        const { error } = await supabase.from("saved_searches").delete().eq("id", id);
        if (error) return null;
        set((s) => ({ saved: s.saved.filter((x) => x.id !== id) }));
        return removed;
      },

      restoreSaved: async (item) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return;
        const { error } = await supabase.from("saved_searches").insert({
          id: item.id,
          owner_id: userId,
          name: item.name,
          q: item.q,
          alerts: item.alerts,
          new_count: item.newCount,
        });
        if (error) return;
        set((s) => (s.saved.some((x) => x.id === item.id) ? {} : { saved: [item, ...s.saved] }));
      },

      addExport: async ({ name, rows, fmt }) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return null;
        const id = nextId("e");
        const ts = Date.now();
        const { error } = await supabase.from("exports").insert({
          id,
          owner_id: userId,
          name,
          rows,
          fmt,
          ts,
        });
        if (error) {
          set({ loadError: errorMessage(error) });
          return null;
        }
        set((s) => ({ exports: [{ id, name, rows, fmt, ts }, ...s.exports] }));
        return id;
      },

      addTeamMembers: async (rows) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId || !rows.length) return null;
        const orgId = useSession.getState().user?.orgId ?? null;
        const now = Date.now();
        const members: TeamMember[] = rows.map((row) => ({
          id: nextId("tm"),
          name: row.name,
          email: row.email,
          role: row.role,
          cap: row.cap,
          used: 0,
          last: 0,
          status: "Invited",
        }));
        const { error } = await supabase.from("team_members").insert(
          members.map((m) => ({
            id: m.id,
            owner_id: userId,
            org_id: orgId,
            name: m.name,
            email: m.email,
            role: m.role,
            cap: m.cap,
            used: 0,
            last: 0,
            status: m.status,
            created_at: new Date(now).toISOString(),
          })),
        );
        if (error) {
          set({ loadError: errorMessage(error) });
          return null;
        }
        set((s) => ({ team: [...s.team, ...members] }));
        return members;
      },

      setRole: async (id, role) => {
        if (!id) return false;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return false;
        const { error } = await supabase.from("team_members").update({ role }).eq("id", id);
        if (error) return false;
        set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, role } : m)) }));
        return true;
      },

      setCap: async (id, cap) => {
        if (!id) return false;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return false;
        const { error } = await supabase.from("team_members").update({ cap }).eq("id", id);
        if (error) return false;
        set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, cap } : m)) }));
        return true;
      },

      removeMember: async (id) => {
        const removed = get().team.find((m) => m.id === id) ?? null;
        if (!removed) return null;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        const { error } = await supabase.from("team_members").delete().eq("id", id);
        if (error) return null;
        set((s) => ({ team: s.team.filter((m) => m.id !== id) }));
        return removed;
      },

      restoreMember: async (member) => {
        const userId = await workspaceUserId();
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) return;
        const orgId = useSession.getState().user?.orgId ?? null;
        const { error } = await supabase.from("team_members").insert({
          id: member.id,
          owner_id: userId,
          org_id: orgId,
          name: member.name,
          email: member.email,
          role: member.role,
          cap: member.cap,
          used: member.used,
          last: member.last,
          status: member.status,
        });
        if (error) return;
        set((s) =>
          s.team.some((m) => m.id === member.id) ? {} : { team: [...s.team, member] },
        );
      },

      toggleIntegr: (key) =>
        set((s) => {
          const integr = { ...s.integr };
          if (integr[key]) delete integr[key];
          else integr[key] = true;
          return { integr };
        }),

      stepDone: async (key) => {
        if (get().check[key]) return { reward: 0, claimed: false };
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        const { data, error } = await supabase.rpc("record_checklist_step", { p_key: key });
        if (error) return null;
        const result = (data ?? {}) as Row;
        const check = { ...get().check };
        if (result.checklist && typeof result.checklist === "object") {
          for (const k of CHECK_KEYS) {
            if ((result.checklist as Row)[k] === true) check[k] = true;
          }
        } else {
          check[key] = true;
        }
        const credits = Number(result.credits);
        set({
          check,
          credits: Number.isFinite(credits) ? credits : get().credits,
        });
        return {
          reward: Number(result.reward) || 0,
          claimed: result.already !== true,
        };
      },
    }),
    {
      name: "ls2-workspace-ui",
      skipHydration: true,
      partialize: (s) => ({
        keys: s.keys,
        integr: s.integr,
        billing: s.billing,
        sampleNote: s.sampleNote,
      }),
    },
  ),
);

export const getWorkspace = () => useWorkspace.getState();

/** Rehydrate local UI state, load the session if needed, then fetch live data. */
export function rehydrateWorkspace(): Promise<void> {
  if (rehydrateInflight) return rehydrateInflight;
  rehydrateInflight = (async () => {
    try {
      await useWorkspace.persist.rehydrate();
    } catch {
      // ignore corrupt local storage
    }
    const session = useSession.getState();
    if (!session.hydrated) await session.loadSession();
    const state = useSession.getState();
    const uid = state.user?.id;
    if (!uid) {
      useWorkspace.getState().resetLive();
      return;
    }
    useWorkspace.setState({ userId: uid });
    await useWorkspace.getState().load(uid);
  })();
  return rehydrateInflight.finally(() => {
    rehydrateInflight = null;
  });
}

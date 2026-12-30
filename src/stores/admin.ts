"use client";

import { create } from "zustand";
import { fallbackStoredPlans, getPlan, storedPlans } from "@/lib/plans";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AdminUser,
  AuditEntry,
  DataSource,
  FulfilmentRequest,
  Order,
  Org,
  PrivacyRequest,
  Ticket,
} from "@/lib/types";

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

export interface AdminStats {
  people: number;
  verified90: number;
  companies: number;
  unlocks: number;
  bounced: number;
  suppressions: number;
  coverage: { country: string; count: number }[];
}

export interface AdminResult {
  ok: boolean;
  error?: string;
  data?: Record<string, unknown>;
}

interface AdminState {
  orgs: Org[];
  users: AdminUser[];
  orders: Order[];
  requests: FulfilmentRequest[];
  tickets: Ticket[];
  privacy: PrivacyRequest[];
  sources: DataSource[];
  plans: AdminPlan[];
  coupons: Coupon[];
  flags: Flags;
  audit: AuditEntry[];
  stats: AdminStats | null;
  dirty: boolean;
  loading: boolean;
  loaded: boolean;
  error: string | null;

  load: (force?: boolean) => Promise<void>;
  loadStats: (force?: boolean) => Promise<void>;
  updatePlan: (id: string, key: "monthly" | "credits", val: number) => void;
  togglePlanLive: (id: string, live: boolean) => void;
  publishPlans: () => Promise<AdminResult>;
  toggleCoupon: (code: string, on: boolean) => Promise<AdminResult>;
  addCoupon: (c: Coupon) => Promise<AdminResult>;
  setFlag: <K extends keyof Flags>(key: K, val: Flags[K]) => Promise<AdminResult>;
  adjustCredits: (
    orgId: string,
    delta: number,
    reason: string,
    note: string,
  ) => Promise<AdminResult>;
  setOrgStatus: (orgId: string, status: Org["status"], reason?: string) => Promise<AdminResult>;
  setUserStatus: (userId: string, status: AdminUser["status"]) => Promise<AdminResult>;
  setStaff: (email: string, isAdmin: boolean) => Promise<AdminResult>;
  updateOrder: (id: string, status: Order["status"], note?: string) => Promise<AdminResult>;
  confirmOrderPayment: (id: string, note?: string) => Promise<AdminResult>;
  updateRequest: (
    id: string,
    patch: { status?: string; owner?: string; progress?: number },
  ) => Promise<AdminResult>;
  updateTicket: (id: string, status: Ticket["status"], note?: string) => Promise<AdminResult>;
  completePrivacy: (id: string) => Promise<AdminResult>;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;

const DEFAULT_FLAGS: Flags = {
  signupBonus: 100,
  bounceDays: 30,
  exitOffer: true,
  whatsapp: true,
  api: true,
  maintenance: false,
  selfServeRefund: true,
  requireMfaStaff: false,
};

type Row = Record<string, unknown>;

function obj(value: unknown): Row {
  return value && typeof value === "object" ? (value as Row) : {};
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.map(obj) : [];
}

function s(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseDate(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 0 && value < 1e12 ? value * 1000 : value;
  }
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) {
    const parsed = Number(raw);
    return parsed > 0 && parsed < 1e12 ? parsed * 1000 : parsed;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function relativeTime(value: unknown, fallback = "just now"): string {
  const at = parseDate(value);
  if (!at) return typeof value === "string" && value ? value : fallback;
  const diff = Math.max(0, Date.now() - at);
  if (diff < 60_000) return "just now";
  if (diff < HOUR) return `${Math.floor(diff / 60_000)} min ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} h ago`;
  if (diff < 2 * DAY) return "yesterday";
  return `${Math.floor(diff / DAY)} days ago`;
}

function orgStatus(value: unknown): Org["status"] {
  const v = s(value);
  return v === "Suspended" || v === "Past due" ? v : "Active";
}

function accountStatus(value: unknown): AdminUser["status"] {
  const v = s(value);
  return v === "Locked" || v === "Suspended" ? v : "Active";
}

function orderStatus(value: unknown): Order["status"] {
  const v = s(value);
  return v === "Failed" || v === "Refunded" || v === "Pending" ? v : "Paid";
}

function ticketStatus(value: unknown): Ticket["status"] {
  const v = s(value);
  return v === "Pending" || v === "Solved" ? v : "Open";
}

function ticketPriority(value: unknown): Ticket["pri"] {
  const v = s(value);
  return v === "Low" || v === "Medium" || v === "High" ? v : "Urgent";
}

function privacyStatus(value: unknown): PrivacyRequest["status"] {
  const v = s(value);
  return v === "In progress" || v === "Done" ? v : "New";
}

function sourceStatus(value: unknown): DataSource["status"] {
  const v = s(value);
  return v === "Stale" || v === "Degraded" ? v : "Healthy";
}

function mapFlags(rowsIn: Row[]): Flags {
  const byKey = new Map(rowsIn.map((row) => [s(row.key), row]));
  const numberValue = (key: string, fallback: number) => {
    const row = byKey.get(key);
    if (!row) return fallback;
    const n = Number(obj(row.extra).value);
    return Number.isFinite(n) ? n : fallback;
  };
  const boolValue = (key: keyof Flags, fallback: boolean) => {
    const row = byKey.get(key);
    return row ? Boolean(row.on) : fallback;
  };
  return {
    signupBonus: numberValue("signupBonus", DEFAULT_FLAGS.signupBonus),
    bounceDays: numberValue("bounceDays", DEFAULT_FLAGS.bounceDays),
    exitOffer: boolValue("exitOffer", DEFAULT_FLAGS.exitOffer),
    whatsapp: boolValue("whatsapp", DEFAULT_FLAGS.whatsapp),
    api: boolValue("api", DEFAULT_FLAGS.api),
    maintenance: boolValue("maintenance", DEFAULT_FLAGS.maintenance),
    selfServeRefund: boolValue("selfServeRefund", DEFAULT_FLAGS.selfServeRefund),
    requireMfaStaff: boolValue("requireMfaStaff", DEFAULT_FLAGS.requireMfaStaff),
  };
}

function mapOrgs(rowsIn: Row[], planNames: Map<string, string>): Org[] {
  return rowsIn.map((row) => {
    const planId = s(row.plan, "free");
    const planName =
      planNames.get(planId) ?? getPlan(planId)?.name ?? (planId ? planId[0].toUpperCase() + planId.slice(1) : "Free");
    return {
      id: s(row.id),
      name: s(row.name, "Untitled workspace"),
      owner: s(row.owner, "—"),
      plan: planName,
      planId,
      seats: num(row.seats, 1),
      mrr: num(row.mrr),
      credits: num(row.credits),
      used30: num(row.used30),
      country: s(row.country, "—"),
      cc: s(row.cc),
      signup: parseDate(row.signup) || parseDate(row.created_at),
      status: orgStatus(row.status),
      health: Math.max(0, Math.min(100, num(row.health))),
      pay: s(row.pay, "—"),
    };
  });
}

function mapUsers(
  rowsIn: Row[],
  orgNames: Map<string, string>,
  orgOwners: Map<string, string>,
): AdminUser[] {
  return rowsIn.map((row) => {
    const id = s(row.id);
    const orgId = s(row.org_id);
    const platformAdmin = s(row.role) === "admin";
    const isOwner = orgOwners.get(orgId) === id;
    return {
      id,
      name: s(row.name, s(row.email, "User")),
      email: s(row.email),
      org: orgNames.get(orgId) ?? "No workspace",
      orgId,
      role: platformAdmin ? (isOwner ? "Owner + Admin" : "Admin") : isOwner ? "Owner" : "Member",
      last: 0,
      mfa: false,
      platformAdmin,
      status: accountStatus(row.status),
    };
  });
}

function mapOrders(rowsIn: Row[]): Order[] {
  return rowsIn.map((row) => {
    const extra = obj(row.extra);
    return {
      id: s(row.id),
      org: s(row.org, "Unknown customer"),
      kind: s(row.kind, "Order"),
      amount: num(row.amount),
      method: s(row.method, "—"),
      status: orderStatus(row.status),
      ts: parseDate(row.ts) || parseDate(row.created_at),
      credits: num(extra.credits) || undefined,
      coupon: s(extra.coupon) || undefined,
      customerEmail: s(extra.customer_email) || undefined,
    };
  });
}

function mapRequests(rowsIn: Row[]): FulfilmentRequest[] {
  const now = Date.now();
  return rowsIn.map((row) => {
    const status = s(row.status, "New");
    const created = parseDate(row.created_at) || now;
    const dueDays = num(row.due, 2);
    const deadline = created + dueDays * DAY;
    const due = status === "Delivered" ? -1 : Math.ceil((deadline - now) / DAY);
    return {
      id: s(row.id),
      org: s(row.org, "Unknown workspace"),
      what: s(row.what, "Custom list request"),
      count: num(row.count),
      due,
      status,
      owner: s(row.owner, "Unassigned"),
      progress: Math.max(0, Math.min(100, num(row.progress))),
    };
  });
}

function mapTickets(rowsIn: Row[]): Ticket[] {
  const now = Date.now();
  return rowsIn.map((row) => {
    const created = parseDate(row.created_at);
    const age = created ? Math.max(0, Math.round((now - created) / HOUR)) : num(row.age);
    const extra = obj(row.extra);
    return {
      id: s(row.id),
      org: s(row.org, "Unknown workspace"),
      subject: s(row.subject, "Support request"),
      pri: ticketPriority(row.pri),
      status: ticketStatus(row.status),
      age,
      tag: s(row.tag, "General"),
      message: s(extra.message) || undefined,
      reply: s(extra.reply) || undefined,
    };
  });
}

function mapPrivacy(rowsIn: Row[]): PrivacyRequest[] {
  const now = Date.now();
  return rowsIn.map((row) => {
    const created = parseDate(row.created_at) || now;
    const status = privacyStatus(row.status);
    const extra = obj(row.extra);
    const originalReceived = num(row.received);
    const originalDue = num(row.due, 30);
    const deadline = created + Math.max(1, originalReceived + originalDue) * DAY;
    return {
      id: s(row.id),
      type: s(row.type, "Access request"),
      who: s(row.who, "—"),
      note:
        [s(extra.name), s(extra.company), s(extra.details)].filter(Boolean).join(" · ") || undefined,
      received: Math.max(0, Math.floor((now - created) / DAY)),
      due: status === "Done" ? -1 : Math.ceil((deadline - now) / DAY),
      status,
    };
  });
}

function mapSources(rowsIn: Row[]): DataSource[] {
  return rowsIn.map((row) => ({
    name: s(row.name, "Unnamed source"),
    records: num(row.records),
    fresh: num(row.fresh),
    accuracy: num(row.accuracy),
    status: sourceStatus(row.status),
  }));
}

function mapAudit(rowsIn: Row[]): AuditEntry[] {
  return rowsIn.map((row) => {
    const at = parseDate(row.created_at) || parseDate(row.when_at);
    return {
      who: s(row.who, "System"),
      what: s(row.what, "Admin action"),
      when: relativeTime(row.created_at || row.when_at),
      icon: s(row.icon, "edit"),
      at: at || undefined,
    };
  });
}

function mapStats(value: unknown): AdminStats | null {
  const raw = obj(value);
  if (!Object.keys(raw).length) return null;
  const coverage = Array.isArray(raw.coverage)
    ? raw.coverage.map((item) => {
        const c = obj(item);
        return { country: s(c.country, "—"), count: num(c.count) };
      })
    : [];
  return {
    people: num(raw.people),
    verified90: num(raw.verified90),
    companies: num(raw.companies),
    unlocks: num(raw.unlocks),
    bounced: num(raw.bounced),
    suppressions: num(raw.suppressions),
    coverage,
  };
}

function failed(error: string): AdminResult {
  return { ok: false, error };
}

async function rpc(name: string, args: Record<string, unknown>): Promise<AdminResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return failed("Supabase is not configured.");
  const { data, error } = await supabase.rpc(name, args);
  if (error) return failed(error.message || "Request failed.");
  return {
    ok: true,
    data: data && typeof data === "object" ? (data as Record<string, unknown>) : undefined,
  };
}

let adminInflight: Promise<void> | null = null;
let statsInflight: Promise<void> | null = null;

export const useAdmin = create<AdminState>()((set, get) => ({
  orgs: [],
  users: [],
  orders: [],
  requests: [],
  tickets: [],
  privacy: [],
  sources: [],
  plans: fallbackStoredPlans().map((p) => ({
    id: p.id,
    name: p.name,
    monthly: p.monthly ?? 0,
    credits: p.credits ?? 0,
    seats: p.seats,
    live: p.live,
  })),
  coupons: [],
  flags: DEFAULT_FLAGS,
  audit: [],
  stats: null,
  dirty: false,
  loading: false,
  loaded: false,
  error: null,

  load: async (force = false) => {
    if (adminInflight && !force) return adminInflight;
    while (adminInflight) {
      const current = adminInflight;
      await current.catch(() => {});
      if (adminInflight === current) adminInflight = null;
    }
    if (get().loaded && !force) return;
    const run = (async () => {
      set({ loading: true, error: null });
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        set({ loading: false, loaded: true, error: "Supabase is not configured." });
        return;
      }
      try {
        const [
          orgRes,
          profileRes,
          orderRes,
          requestRes,
          ticketRes,
          privacyRes,
          sourceRes,
          planRes,
          couponRes,
          flagRes,
          auditRes,
        ] = await Promise.all([
          supabase.from("orgs").select("*").order("created_at", { ascending: false }).limit(1000),
          supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(2000),
          supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
          supabase
            .from("fulfilment_requests")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(1000),
          supabase.from("tickets").select("*").order("created_at", { ascending: false }).limit(1000),
          supabase
            .from("privacy_requests")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(1000),
          supabase.from("data_sources").select("*").order("records", { ascending: false }).limit(200),
          supabase.from("plans").select("*"),
          supabase.from("coupons").select("*").order("created_at", { ascending: false }),
          supabase.from("flags").select("*"),
          supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200),
        ]);

        const planRows = rows(planRes.data);
        const stored = storedPlans(planRows);
        const planDefs = stored.length ? stored : fallbackStoredPlans();
        const planNames = new Map(planDefs.map((p) => [p.id, p.name]));

        const orgRows = rows(orgRes.data);
        const orgNames = new Map(orgRows.map((row) => [s(row.id), s(row.name, "Untitled workspace")]));
        const orgOwners = new Map(orgRows.map((row) => [s(row.id), s(row.owner_id)]));

        const firstError = [
          orgRes.error,
          profileRes.error,
          orderRes.error,
          requestRes.error,
          ticketRes.error,
          privacyRes.error,
          sourceRes.error,
          planRes.error,
          couponRes.error,
          flagRes.error,
          auditRes.error,
        ].find(Boolean);

        set({
          orgs: mapOrgs(orgRows, planNames),
          users: mapUsers(rows(profileRes.data), orgNames, orgOwners),
          orders: mapOrders(rows(orderRes.data)),
          requests: mapRequests(rows(requestRes.data)),
          tickets: mapTickets(rows(ticketRes.data)),
          privacy: mapPrivacy(rows(privacyRes.data)),
          sources: mapSources(rows(sourceRes.data)),
          plans: planDefs.map((p) => ({
            id: p.id,
            name: p.name,
            monthly: p.monthly ?? 0,
            credits: p.credits ?? 0,
            seats: p.seats,
            live: p.live,
          })),
          coupons: rows(couponRes.data).map((row) => ({
            code: s(row.code),
            off: num(row.off),
            uses: num(row.uses),
            limit: row.limit === null || row.limit === undefined ? null : num(row.limit),
            ends: s(row.ends, "–"),
            on: Boolean(row.on),
          })),
          flags: mapFlags(rows(flagRes.data)),
          audit: mapAudit(rows(auditRes.data)),
          dirty: false,
          loading: false,
          loaded: true,
          error: firstError ? `Some admin data couldn't load: ${firstError.message}` : null,
        });
      } catch (err) {
        set({
          loading: false,
          loaded: true,
          error: err instanceof Error ? err.message : "Couldn't load admin data.",
        });
      }
    })();
    adminInflight = run;
    try {
      await run;
    } finally {
      if (adminInflight === run) adminInflight = null;
    }
  },

  loadStats: async (force = false) => {
    if (statsInflight) return statsInflight;
    if (get().stats && !force) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const run = (async () => {
      try {
        const { data, error } = await supabase.rpc("admin_data_stats");
        if (!error) set({ stats: mapStats(data) });
      } catch {
        return;
      }
    })();
    statsInflight = run;
    try {
      await run;
    } finally {
      if (statsInflight === run) statsInflight = null;
    }
  },

  updatePlan: (id, key, val) =>
    set((state) => ({
      dirty: true,
      plans: state.plans.map((p) => (p.id === id ? { ...p, [key]: val } : p)),
    })),

  togglePlanLive: (id, live) =>
    set((state) => ({
      dirty: true,
      plans: state.plans.map((p) => (p.id === id ? { ...p, live } : p)),
    })),

  publishPlans: async () => {
    const payload = get().plans.map((p) => ({
      id: p.id,
      name: p.name,
      monthly: p.monthly,
      credits: p.credits,
      seats: p.seats,
      live: p.live,
    }));
    const result = await rpc("admin_publish_plans", { p_plans: payload });
    if (result.ok) {
      set({ dirty: false });
      void get().load(true);
    }
    return result;
  },

  toggleCoupon: async (code, on) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return failed("Supabase is not configured.");
    const { error } = await supabase
      .from("coupons")
      .update({ on, updated_at: new Date().toISOString() })
      .eq("code", code);
    if (error) return failed(error.message || "Couldn't update the coupon.");
    await rpc("admin_log", {
      p_what: `${on ? "enabled" : "disabled"} coupon ${code}`,
      p_icon: "gift",
    });
    void get().load(true);
    return { ok: true };
  },

  addCoupon: async (c) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return failed("Supabase is not configured.");
    const { error } = await supabase.from("coupons").insert({
      code: c.code,
      off: c.off,
      uses: c.uses,
      limit: c.limit,
      ends: c.ends,
      on: c.on,
    });
    if (error) return failed(error.message || "Couldn't create the coupon.");
    await rpc("admin_log", { p_what: `created coupon ${c.code}`, p_icon: "gift" });
    void get().load(true);
    return { ok: true };
  },

  setFlag: async (key, val) => {
    const numeric = key === "signupBonus" || key === "bounceDays";
    const p_on = typeof val === "boolean" ? val : true;
    const p_extra = numeric ? { value: Number(val) } : {};
    const result = await rpc("admin_set_flag", { p_key: key, p_on, p_extra });
    if (result.ok) void get().load(true);
    return result;
  },

  adjustCredits: async (orgId, delta, reason, note) => {
    const result = await rpc("admin_adjust_credits", {
      p_org_id: orgId,
      p_delta: delta,
      p_reason: reason,
      p_note: note,
    });
    if (result.ok) void get().load(true);
    return result;
  },

  setOrgStatus: async (orgId, status, reason = "") => {
    const result = await rpc("admin_set_org_status", {
      p_org_id: orgId,
      p_status: status,
      p_reason: reason,
    });
    if (result.ok) void get().load(true);
    return result;
  },

  setUserStatus: async (userId, status) => {
    const result = await rpc("admin_set_user_status", { p_user_id: userId, p_status: status });
    if (result.ok) void get().load(true);
    return result;
  },

  setStaff: async (email, isAdmin) => {
    const result = await rpc("admin_set_staff", { p_email: email, p_is_admin: isAdmin });
    if (result.ok) void get().load(true);
    return result;
  },

  updateOrder: async (id, status, note = "") => {
    const result = await rpc("admin_update_order", { p_id: id, p_status: status, p_note: note });
    if (result.ok) void get().load(true);
    return result;
  },

  confirmOrderPayment: async (id, note = "") => {
    const result = await rpc("admin_confirm_order_payment", { p_id: id, p_note: note });
    if (result.ok) void get().load(true);
    return result;
  },

  updateRequest: async (id, patch) => {
    const result = await rpc("admin_update_fulfilment_request", {
      p_id: id,
      p_status: patch.status ?? null,
      p_owner: patch.owner ?? null,
      p_progress: patch.progress ?? null,
    });
    if (result.ok) void get().load(true);
    return result;
  },

  updateTicket: async (id, status, note) => {
    const result = await rpc("admin_update_ticket", {
      p_id: id,
      p_status: status,
      p_note: note ?? null,
    });
    if (result.ok) void get().load(true);
    return result;
  },

  completePrivacy: async (id) => {
    const result = await rpc("admin_complete_privacy_request", { p_id: id });
    if (result.ok) void get().load(true);
    return result;
  },
}));

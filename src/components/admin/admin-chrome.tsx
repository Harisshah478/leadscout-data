"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Cmd } from "@/components/overlays/palette";
import type { MenuItem } from "@/components/overlays/menu";
import { Icon } from "@/components/ui/icon";
import { useAdmin } from "@/stores/admin";
import { useSession } from "@/stores/session";
import { useTheme } from "@/stores/theme";
import { useWorkspace } from "@/stores/workspace";
import { Shell, type NavEntry } from "@/components/shell/shell";

const GOTO: [string, string, string][] = [
  ["Overview", "chart", "/admin"],
  ["Customers", "building", "/admin/customers"],
  ["Users", "users", "/admin/users"],
  ["Support inbox", "inbox", "/admin/support"],
  ["Payments", "card", "/admin/orders"],
  ["Plans & pricing", "tag", "/admin/plans"],
  ["Data quality", "db", "/admin/data"],
  ["Done-for-you queue", "layers", "/admin/requests"],
  ["Privacy requests", "shield", "/admin/privacy"],
  ["Audit log", "activity", "/admin/audit"],
  ["Staff & roles", "lock", "/admin/staff"],
  ["Platform settings", "sliders", "/admin/settings"],
];

export function AdminChrome({ children }: { children: ReactNode }) {
  const router = useRouter();
  const toggleTheme = useTheme((s) => s.toggle);
  const user = useSession((s) => s.user);
  const flags = useAdmin((s) => s.flags);
  const audit = useAdmin((s) => s.audit);
  const orgs = useAdmin((s) => s.orgs);
  const tickets = useAdmin((s) => s.tickets);
  const requests = useAdmin((s) => s.requests);
  const loadError = useAdmin((s) => s.error);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const staffName = user?.name || "Staff";
  const staffEmail = user?.email || "";
  const staffRole = user?.isAdmin ? "Super admin" : "Staff";

  useEffect(() => {
    let alive = true;
    void (async () => {
      await useSession.getState().loadSession();
      await useAdmin.getState().load();
      if (alive) document.documentElement.dataset.appReady = "1";
    })();
    return () => {
      alive = false;
    };
  }, []);

  const nav: NavEntry[] = [
    { href: "/admin", text: "Overview", icon: "chart" },
    { group: "Customers" },
    { href: "/admin/customers", text: "Customers", icon: "building" },
    { href: "/admin/users", text: "Users", icon: "users" },
    {
      href: "/admin/support",
      text: "Support inbox",
      icon: "inbox",
      badge: String(tickets.filter((t) => t.status === "Open").length),
      badgeCls: "badge--bad",
    },
    { group: "Revenue" },
    { href: "/admin/orders", text: "Payments", icon: "card" },
    { href: "/admin/plans", text: "Plans & pricing", icon: "tag" },
    { group: "Data" },
    { href: "/admin/data", text: "Data quality", icon: "db" },
    {
      href: "/admin/requests",
      text: "Fulfilment queue",
      icon: "layers",
      badge: String(requests.filter((r) => r.status !== "Delivered").length),
    },
    { href: "/admin/privacy", text: "Privacy requests", icon: "shield" },
    { group: "System" },
    { href: "/admin/audit", text: "Audit log", icon: "activity" },
    { href: "/admin/staff", text: "Staff & roles", icon: "lock" },
    { href: "/admin/settings", text: "Platform settings", icon: "sliders" },
  ];

  const commands: Cmd[] = [
    ...GOTO.map(([text, icon, href]) => ({
      group: "Go to",
      text,
      icon: icon as Cmd["icon"],
      run: () => router.push(href),
    })),
    ...orgs.map((o) => ({
      group: "Customers",
      text: o.name,
      icon: "building" as const,
      run: () => router.push("/admin/customers"),
    })),
  ];

  const meMenu: MenuItem[] = [
    { label: staffEmail || "Signed in" },
    { text: "Customer app", icon: "home", href: "/app" },
    { text: "Marketing site", icon: "globe", href: "/" },
    {
      text: "Keyboard shortcuts",
      icon: "help",
      run: () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "?" })),
    },
    "-",
    { text: "Toggle dark mode", icon: "moon", run: toggleTheme },
    {
      text: "Log out",
      icon: "logout",
      run: () => {
        void useSession
          .getState()
          .signOut()
          .then(() => {
            useWorkspace.getState().reset();
            router.replace("/login");
            router.refresh();
          });
      },
    },
  ];

  return (
    <>
      {flags.maintenance && !bannerDismissed && (
        <div className="banner" style={{ background: "var(--bad)" }}>
          <b>Maintenance mode is on.</b> Unlocks and payments are paused for customers.
          <button
            className="banner__x"
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setBannerDismissed(true)}
          >
            <Icon name="x" />
          </button>
        </div>
      )}
      {loadError && (
        <div className="banner" style={{ background: "var(--bad)" }}>
          <b>Admin data couldn&apos;t fully load.</b> {loadError}
        </div>
      )}

      <Shell
        home="/admin"
        userName={staffName}
        nav={nav}
        crumbRoot="Admin"
        commands={commands}
        meMenu={meMenu}
        notifications={
          <ul className="timeline">
            {audit.length ? (
              audit.slice(0, 6).map((a, i) => (
                <li key={i}>
                  {a.who} {a.what}
                  <small>{a.when}</small>
                </li>
              ))
            ) : (
              <li className="muted">No admin activity yet.</li>
            )}
          </ul>
        }
        bottom={[
          { href: "/admin", text: "Overview", icon: "chart" },
          { href: "/admin/customers", text: "Customers", icon: "building" },
          { href: "/admin/support", text: "Support", icon: "inbox" },
          { href: "/admin/orders", text: "Payments", icon: "card" },
        ]}
        goKeys={{
          h: "/admin",
          c: "/admin/customers",
          u: "/admin/users",
          p: "/admin/orders",
          s: "/admin/support",
          d: "/admin/data",
        }}
        shortcuts={[
          ["g then c", "Customers"],
          ["g then p", "Payments"],
          ["g then s", "Support"],
        ]}
        foot={
          <div className="meter">
            <div className="meter__top">
              <span>Signed in as</span>
            </div>
            <b>{staffName}</b>
            <div className="muted" style={{ fontSize: 12.5 }}>
              {staffRole}
            </div>
            <Link className="btn btn--secondary btn--sm btn--block" href="/app">
              <Icon name="home" size="sm" />
              Open customer app
            </Link>
          </div>
        }
      >
        {children}
      </Shell>
    </>
  );
}

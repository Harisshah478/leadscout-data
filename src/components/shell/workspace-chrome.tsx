"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Cmd } from "@/components/overlays/palette";
import type { MenuItem } from "@/components/overlays/menu";
import { Menu } from "@/components/overlays/menu";
import { Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { n } from "@/lib/format";
import { getPlan } from "@/lib/plans";
import { rehydrateSession, useSession } from "@/stores/session";
import { useTheme } from "@/stores/theme";
import { rehydrateWorkspace, useWorkspace } from "@/stores/workspace";
import { Shell, type NavEntry } from "./shell";

const NOTIFICATIONS: [string, string][] = [
  ["4 new people match “HR managers, Islamabad”", "today"],
  ["3 saved contacts changed jobs", "yesterday"],
  ["Your done-for-you list “Hospital administrators” was delivered", "yesterday"],
  ["Credits renew on 1 January", "2 days ago"],
];

export function WorkspaceChrome({ children }: { children: ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const toggleTheme = useTheme((s) => s.toggle);
  const user = useSession((s) => s.user);
  const hydrated = useSession((s) => s.hydrated);
  const signOut = useSession((s) => s.signOut);
  const credits = useWorkspace((s) => s.credits);
  const lists = useWorkspace((s) => s.lists);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const checked = useRef(false);

  // `sessionStorage` is client-only, so it is read through useSyncExternalStore
  // (server snapshot = "dismissed") to keep hydration clean.
  const ban = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    },
    () => {
      try {
        return sessionStorage.getItem("ls2-ban") ?? "";
      } catch {
        return "1";
      }
    },
    () => "1",
  );

  useEffect(() => {
    rehydrateSession();
    rehydrateWorkspace();
    // signals "React is mounted and keyboard shortcuts are live" to e2e tests
    document.documentElement.dataset.appReady = "1";
  }, []);

  // one-shot guard: logged-out visitors land on /login, but a deliberate
  // "Log out" must be free to go back to the marketing site.
  useEffect(() => {
    if (!hydrated || checked.current) return;
    checked.current = true;
    if (!user) router.replace("/login");
  }, [hydrated, user, router]);

  // The shell must render during SSR (the pages under it are dropped from the
  // prerender otherwise), so it falls back to neutral values until `ls2-user`
  // has been read. A signed-out visitor is redirected by the effect above.
  const name = user?.name ?? "";
  const company = user?.company ?? "";
  const planId = user?.plan || "free";
  const plan = getPlan(planId) ?? getPlan("free")!;
  const denom = planId === "free" ? 100 : plan.credits;
  const pct = denom ? Math.min(100, (credits / denom) * 100) : 0;

  const nav: NavEntry[] = [
    { href: "/app", text: "Home", icon: "home" },
    { group: "Prospect" },
    { href: "/app/search", text: "Find people", icon: "users" },
    { href: "/app/companies", text: "Find companies", icon: "building" },
    {
      href: "/app/lists",
      text: "Lists",
      icon: "list",
      badge: String(lists.length),
    },
    { href: "/app/enrich", text: "Enrich a file", icon: "upload" },
    { href: "/app/requests", text: "Done-for-you", icon: "inbox" },
    { href: "/app/exports", text: "Exports", icon: "download" },
    { group: "Workspace" },
    { href: "/app/team", text: "Team", icon: "user" },
    { href: "/app/billing", text: "Billing & credits", icon: "card" },
    { href: "/app/integrations", text: "API & integrations", icon: "plug" },
    { href: "/app/settings", text: "Settings", icon: "gear" },
  ];

  const goto: [string, string, string][] = [
    ["Home", "home", "/app"],
    ["Find people", "users", "/app/search"],
    ["Find companies", "building", "/app/companies"],
    ["Lists", "list", "/app/lists"],
    ["Enrich a file", "upload", "/app/enrich"],
    ["Done-for-you lists", "inbox", "/app/requests"],
    ["Exports", "download", "/app/exports"],
    ["Team", "user", "/app/team"],
    ["Billing & credits", "card", "/app/billing"],
    ["API & integrations", "plug", "/app/integrations"],
    ["Settings", "gear", "/app/settings"],
  ];

  const commands: Cmd[] = [
    ...goto.map(([text, icon, href]) => ({
      group: "Go to",
      text,
      icon: icon as Cmd["icon"],
      run: () => router.push(href),
    })),
    {
      group: "Actions",
      text: "Buy credits",
      icon: "coins",
      run: () => router.push("/app/billing"),
    },
    {
      group: "Actions",
      text: "Invite a teammate",
      icon: "plus",
      run: () => router.push("/app/team"),
    },
    { group: "Actions", text: "Toggle dark mode", icon: "moon", run: toggleTheme },
    ...lists.map((l) => ({
      group: "Lists",
      text: l.name,
      icon: "list" as const,
      run: () => router.push("/app/lists/" + l.id),
    })),
  ];

  const meMenu: MenuItem[] = [
    { label: user?.email ?? "" },
    { text: "Settings", icon: "gear", href: "/app/settings" },
    { text: "Billing", icon: "card", href: "/app/billing" },
    {
      text: "Keyboard shortcuts",
      icon: "help",
      run: () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "?" })),
    },
    { text: "Admin console (staff)", icon: "shield", href: "/admin" },
    "-",
    { text: "Reset demo data", icon: "refresh", run: () => setResetOpen(true) },
    {
      text: "Log out",
      icon: "logout",
      run: () => {
        signOut();
        router.replace("/");
      },
    },
  ];

  const workspace = (
    <Menu
      label="Workspaces"
      items={[
        { label: "Workspaces" },
        { text: company + " ✓", icon: "building", run: () => {} },
        {
          text: "Create workspace",
          icon: "plus",
          run: () => toast("Multiple workspaces arrive with the backend."),
        },
      ]}
    >
      <button className="ws" type="button">
        <Avatar name={company} square />
        <div className="grow">
          <b className="ellipsis">{company}</b>
          <span>{plan.name} plan</span>
        </div>
        <Icon name="chev" size="sm" />
      </button>
    </Menu>
  );

  return (
    <>
      {!bannerDismissed && ban !== "1" && (
        <div className="banner">
          <b>Launch offer:</b> 25% off your first month with code LAUNCH25.
          <Link className="btn btn--primary btn--sm" href="/app/billing">
            See plans
          </Link>
          <button
            className="banner__x"
            type="button"
            aria-label="Dismiss offer"
            onClick={() => {
              setBannerDismissed(true);
              try {
                sessionStorage.setItem("ls2-ban", "1");
              } catch {
                /* private mode */
              }
            }}
          >
            <Icon name="x" />
          </button>
        </div>
      )}

      <Shell
        home="/app"
        userName={name}
        workspace={workspace}
        nav={nav}
        crumbRoot={company}
        topExtra={
          <Link className="top__credits tip hide-sm" href="/app/billing" data-tip="Credits left">
            <Icon name="coins" size="sm" />
            {n(credits)}
          </Link>
        }
        commands={commands}
        meMenu={meMenu}
        notifications={
          <ul className="timeline">
            {NOTIFICATIONS.map(([text, when]) => (
              <li key={text}>
                {text}
                <small>{when}</small>
              </li>
            ))}
          </ul>
        }
        bottom={[
          { href: "/app", text: "Home", icon: "home" },
          { href: "/app/search", text: "Search", icon: "search" },
          { href: "/app/lists", text: "Lists", icon: "list" },
          { href: "/app/billing", text: "Credits", icon: "coins" },
        ]}
        goKeys={{
          h: "/app",
          s: "/app/search",
          c: "/app/companies",
          l: "/app/lists",
          b: "/app/billing",
          t: "/app/team",
        }}
        shortcuts={[
          ["g then s", "Find people"],
          ["g then l", "Lists"],
          ["g then b", "Billing"],
        ]}
        foot={
          <div className="meter">
            <div className="meter__top">
              <span>Credits</span>
              <b>{n(credits)}</b>
            </div>
            <div className="progress">
              <i style={{ width: pct + "%" }} />
            </div>
            <Link className="btn btn--secondary btn--sm btn--block" href="/app/billing">
              Get more credits
            </Link>
          </div>
        }
      >
        {children}
      </Shell>

      <Modal
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset demo data?"
        desc="Clears lists, unlocks and credits stored in this browser."
        ok="Reset"
        danger
        onOk={() => {
          try {
            localStorage.removeItem("ls2-app");
          } catch {
            /* private mode */
          }
          location.reload();
        }}
      />
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Drawer } from "@/components/overlays/drawer";
import { Menu, type MenuItem } from "@/components/overlays/menu";
import { Modal } from "@/components/overlays/modal";
import { CommandPalette, type Cmd } from "@/components/overlays/palette";
import { Avatar } from "@/components/ui/avatar";
import { Icon, Logo, type IconName } from "@/components/ui/icon";
import { useTheme } from "@/stores/theme";

export interface NavEntry {
  /** Group heading — renders a `.nav__group` label instead of a link. */
  group?: string;
  href?: string;
  text?: string;
  icon?: IconName;
  badge?: string;
  badgeCls?: string;
}

/** `useSyncExternalStore` needs a stable, never-changing subscribe. */
function emptySubscribe() {
  return () => {};
}

/** `/app` must not win over `/app/search`, so the longest matching href takes it. */
function longestMatch(nav: NavEntry[], pathname: string): NavEntry | undefined {
  return nav
    .filter((n) => n.href && (pathname === n.href || pathname.startsWith(n.href + "/")))
    .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0];
}

interface ShellProps {
  home: string;
  tag?: string;
  /** Signed-in user, used for the account avatar. */
  userName: string;
  /** Workspace switcher rendered under the brand. */
  workspace?: ReactNode;
  navLabel?: string;
  nav: NavEntry[];
  foot?: ReactNode;
  crumbRoot: string;
  topExtra?: ReactNode;
  banner?: ReactNode;
  commands: Cmd[];
  meMenu: MenuItem[];
  notifications: ReactNode;
  bottom: { href: string; text: string; icon: IconName }[];
  shortcuts?: [string, string][];
  /** `g` + key shortcuts; values are full paths, e.g. `{ s: "/app/search" }`. */
  goKeys?: Record<string, string>;
  children: ReactNode;
}

/** Shared chrome for `/app` and `/admin`: sidebar, top bar, palette, shortcuts. */
export function Shell({
  home,
  tag,
  userName,
  workspace,
  navLabel = "Main",
  nav,
  foot,
  crumbRoot,
  topExtra,
  banner,
  commands,
  meMenu,
  notifications,
  bottom,
  shortcuts = [],
  goKeys = {},
  children,
}: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, init, toggle } = useTheme();
  // `sideAt` is the path the drawer was opened on, so a route change closes it
  // without needing an effect.
  const [sideAt, setSideAt] = useState<string | null>(null);
  const sideOpen = sideAt !== null && sideAt === pathname;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifSeen, setNotifSeen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const gWait = useRef(false);

  const modKey = useSyncExternalStore(
    emptySubscribe,
    () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector(".modal,.drawer")) return;

      if (e.key === "/") {
        const s = document.querySelector<HTMLInputElement>("[data-primary-search]");
        if (s) {
          e.preventDefault();
          s.focus();
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === "g") {
        gWait.current = true;
        setTimeout(() => {
          gWait.current = false;
        }, 900);
      } else if (gWait.current && goKeys[e.key]) {
        gWait.current = false;
        router.push(goKeys[e.key]);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [goKeys, router]);

  const active = longestMatch(nav, pathname);
  const currentText = active?.text ?? "";

  const rows: [string, string][] = [
    [modKey + " K", "Search pages and actions"],
    ["/", "Focus the search box"],
    ["g then h", "Go home"],
    ...shortcuts,
    ["?", "Show this list"],
    ["Esc", "Close dialogs and menus"],
  ];

  return (
    <>
      <a className="skip" href="#view">
        Skip to content
      </a>
      {banner}
      <div className="shell">
        <aside className={sideOpen ? "side is-open" : "side"} id="side" aria-label="Sidebar">
          <Link className="side__brand" href={home}>
            <Logo />
            LeadScout
            {tag && <small>{tag}</small>}
          </Link>
          {workspace}
          <nav className="nav" aria-label={navLabel}>
            {nav.map((n, i) =>
              n.group ? (
                <div key={"g" + i} className="nav__group">
                  {n.group}
                </div>
              ) : (
                <Link
                  key={n.href}
                  href={n.href!}
                  title={n.text}
                  aria-label={n.badge ? `${n.text} (${n.badge})` : n.text}
                  aria-current={n.href === active?.href ? "page" : undefined}
                >
                  <Icon name={n.icon!} />
                  <span>{n.text}</span>
                  {n.badge && (
                    <span className={["badge", n.badgeCls].filter(Boolean).join(" ")}>
                      {n.badge}
                    </span>
                  )}
                </Link>
              ),
            )}
          </nav>
          {foot && <div className="side__foot">{foot}</div>}
        </aside>

        <div className="main">
          <header className="top">
            <button
              className="btn btn--ghost btn--icon menu-btn"
              type="button"
              aria-label="Open navigation"
              aria-controls="side"
              aria-expanded={sideOpen}
              onClick={() => setSideAt(sideOpen ? null : pathname)}
            >
              <Icon name="menu" />
            </button>
            <div className="crumbs">
              <span className="hide-sm">{crumbRoot}</span>
              <span className="hide-sm">
                <Icon name="chevR" size="sm" />
              </span>
              <b>{currentText}</b>
            </div>
            <button
              className="search-trigger"
              type="button"
              aria-label="Search and commands"
              onClick={() => setPaletteOpen(true)}
            >
              <Icon name="search" size="sm" />
              <span>Search or jump to…</span>
              <span className="kbd">{modKey} K</span>
            </button>
            {topExtra}
            <button
              className="btn btn--ghost btn--icon tip"
              type="button"
              data-tip="Notifications"
              aria-label="Notifications"
              style={{ position: "relative" }}
              onClick={() => {
                setNotifSeen(true);
                setNotifOpen(true);
              }}
            >
              <Icon name="bell" />
              <span className="notif-dot" hidden={notifSeen} />
            </button>
            <button
              className="btn btn--ghost btn--icon tip hide-sm"
              type="button"
              data-tip="Theme"
              aria-label="Switch colour theme"
              onClick={toggle}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
            <Menu items={meMenu} label="Account">
              <button className="btn btn--ghost btn--icon" type="button" aria-label="Account menu">
                <Avatar name={userName} />
              </button>
            </Menu>
          </header>
          <main className="page" id="view" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>

      <nav className="bottom-nav" aria-label="Quick">
        {bottom.map((b) => (
          <Link
            key={b.href}
            href={b.href}
            aria-current={b.href === active?.href ? "page" : undefined}
          >
            <Icon name={b.icon} />
            <span>{b.text}</span>
          </Link>
        ))}
      </nav>

      {sideOpen && (
        <div className="scrim side-scrim" style={{ zIndex: 94 }} onClick={() => setSideAt(null)} />
      )}

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} />

      <Drawer
        open={notifOpen}
        onOpenChange={setNotifOpen}
        label="Notifications"
        head={<h2 style={{ fontSize: 17 }}>Notifications</h2>}
      >
        {notifications}
      </Drawer>

      <Modal
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
        title="Keyboard shortcuts"
        cancel="Close"
      >
        <table className="table table--compact">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k + v}>
                <td style={{ width: 120 }}>
                  <span className="kbd">{k}</span>
                </td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Modal>
    </>
  );
}

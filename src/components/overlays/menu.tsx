"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

export type MenuItem =
  | "-"
  | { label: string }
  | {
      text: string;
      icon?: IconName;
      /** Navigation item — rendered as an `<a>`. */
      href?: string;
      run?: () => void;
      danger?: boolean;
    };

interface MenuProps {
  items: MenuItem[];
  /** The element that opens the menu; must be able to take a ref. */
  children: ReactNode;
  align?: "start" | "end";
  label?: string;
}

/** `LS.menu()` — same markup (`.menu` with `hr`, `.menu__label`, `.danger`). */
export function Menu({ items, children, align = "end", label }: MenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu" sideOffset={6} align={align} aria-label={label}>
          {items.map((it, i) => {
            if (it === "-") {
              return (
                <DropdownMenu.Separator key={i} asChild>
                  <hr />
                </DropdownMenu.Separator>
              );
            }
            if ("label" in it) {
              return (
                <DropdownMenu.Label key={i} className="menu__label">
                  {it.label}
                </DropdownMenu.Label>
              );
            }
            if (it.href) {
              return (
                <DropdownMenu.Item key={i} asChild>
                  <a href={it.href} role="menuitem">
                    {it.icon && <Icon name={it.icon} />}
                    {it.text}
                  </a>
                </DropdownMenu.Item>
              );
            }
            return (
              <DropdownMenu.Item key={i} asChild onSelect={() => it.run?.()}>
                <button type="button" role="menuitem" className={it.danger ? "danger" : undefined}>
                  {it.icon && <Icon name={it.icon} />}
                  {it.text}
                </button>
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

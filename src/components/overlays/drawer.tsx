"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name — the original used `<aside aria-label>`. */
  label: string;
  head: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
}

/** `LS.drawer()` — right-hand side panel with the same chrome. */
export function Drawer({ open, onOpenChange, label, head, foot, children }: DrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content className="drawer" aria-label={label}>
          <div className="drawer__hd">
            <div className="grow">{head}</div>
            <Dialog.Close asChild>
              <button className="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Close">
                <Icon name="x" />
              </button>
            </Dialog.Close>
          </div>
          <div className="drawer__bd">{children}</div>
          {foot && <div className="drawer__ft">{foot}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

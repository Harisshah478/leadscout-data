"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

const closeBtn = (
  <button className="btn btn--ghost btn--icon btn--sm" type="button" aria-label="Close">
    <Icon name="x" />
  </button>
);

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  desc?: ReactNode;
  wide?: boolean;
  /** `false` hides the cancel button (used for pure-information dialogs). */
  cancel?: string | false;
  ok?: string;
  danger?: boolean;
  onOk?: () => void | Promise<void>;
  children?: ReactNode;
}

/** `LS.modal()` — centred dialog with focus trap, Esc to close, focus returned on exit. */
export function Modal({
  open,
  onOpenChange,
  title,
  desc,
  wide,
  cancel = "Cancel",
  ok,
  danger,
  onOk,
  children,
}: ModalProps) {
  const [busy, setBusy] = useState(false);

  async function handleOk() {
    if (!onOk || busy) return;
    try {
      const result = onOk();
      if (result instanceof Promise) {
        setBusy(true);
        await result;
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content
          className={wide ? "modal modal--wide" : "modal"}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="modal__hd">
            <div className="grow">
              <Dialog.Title>{title}</Dialog.Title>
              {desc && <Dialog.Description>{desc}</Dialog.Description>}
            </div>
            <Dialog.Close asChild>{closeBtn}</Dialog.Close>
          </div>
          {children && <div className="modal__bd">{children}</div>}
          {(cancel !== false || ok) && (
            <div className="modal__ft">
              {cancel !== false && (
                <Dialog.Close asChild>
                  <button className="btn btn--secondary" type="button">
                    {cancel}
                  </button>
                </Dialog.Close>
              )}
              {ok && (
                <button
                  className={danger ? "btn btn--danger" : "btn btn--primary"}
                  type="button"
                  disabled={busy}
                  aria-busy={busy || undefined}
                  onClick={() => void handleOk()}
                >
                  {busy ? "Working…" : ok}
                </button>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  desc?: ReactNode;
  ok: string;
  danger?: boolean;
  onOk?: () => void | Promise<void>;
}

/** `LS.confirm()` */
export function ConfirmDialog(props: ConfirmProps) {
  return <Modal {...props} />;
}

/** Body content shared with the original unlock dialog. */
export function ModalCallout({
  tone = "ok",
  icon = "shield",
  children,
}: {
  tone?: "ok" | "info" | "warn";
  icon?: "shield" | "help" | "flag";
  children: ReactNode;
}) {
  return (
    <div className={`callout callout--${tone}`}>
      <Icon name={icon} />
      <span>{children}</span>
    </div>
  );
}

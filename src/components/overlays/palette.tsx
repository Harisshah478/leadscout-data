"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { Icon, type IconName } from "@/components/ui/icon";

export interface Cmd {
  group?: string;
  text: string;
  icon?: IconName;
  /** Right-aligned hint shown in the row, e.g. `G then S`. */
  keys?: string;
  run: () => void;
}

interface PaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: Cmd[];
}

/** `LS.palette()` — cmdk-backed, same chrome as the original `.modal.cmdk`. */
export function CommandPalette({ open, onOpenChange, commands }: PaletteProps) {
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command palette"
      contentClassName="modal cmdk"
      overlayClassName="scrim"
      // substring match, like the prototype — not cmdk's fuzzy score
      filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
    >
      <RadixDialog.Title className="sr-only">Command palette</RadixDialog.Title>
      <div className="cmdk__in">
        <Icon name="search" />
        <Command.Input
          placeholder="Search pages and actions."
          aria-label="Search pages and actions"
        />
        <span className="kbd">Esc</span>
      </div>
      <Command.List className="cmdk__list">
        <Command.Empty>Nothing found.</Command.Empty>
        {grouped(commands).map(([group, items]) => (
          <Command.Group key={group} heading={<span className="menu__label">{group}</span>}>
            {items.map((c) => (
              <Command.Item
                key={c.group + ":" + c.text}
                value={`${c.text} ${c.group ?? ""} ${c.keys ?? ""}`}
                onSelect={c.run}
                className="cmdk__item"
              >
                <Icon name={c.icon ?? "arrowR"} />
                <span>{c.text}</span>
                {c.keys && <span className="kbd">{c.keys}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

/** Groups commands while preserving their original order. */
function grouped(commands: Cmd[]): [string, Cmd[]][] {
  const out: [string, Cmd[]][] = [];
  for (const c of commands) {
    const g = c.group ?? "Actions";
    const last = out[out.length - 1];
    if (last && last[0] === g) last[1].push(c);
    else out.push([g, [c]]);
  }
  return out;
}

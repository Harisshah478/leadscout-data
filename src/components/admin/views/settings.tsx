"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardBd, CardFt, CardHd } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { useAdmin, type Flags } from "@/stores/admin";

const PROVIDERS: [string, string][] = [
  ["Card (hosted checkout)", "Not connected"],
  ["JazzCash (manual verification)", "Manual"],
  ["Easypaisa (manual verification)", "Manual"],
  ["Bank transfer (IBFT, manual verification)", "Manual"],
];

function FlagSwitch({
  flag,
  title,
  desc,
  checked,
  onChange,
}: {
  flag: keyof Flags;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="switch" style={{ alignItems: "flex-start" }}>
      <input
        type="checkbox"
        data-f={flag}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i style={{ marginTop: 2 }} />
      <span>
        <b>{title}</b>
        <br />
        <span className="muted" style={{ fontSize: 13 }}>
          {desc}
        </span>
      </span>
    </label>
  );
}

export function SettingsView() {
  const toast = useToast();
  const flags = useAdmin((s) => s.flags);
  const setFlag = useAdmin((s) => s.setFlag);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);

  async function apply<K extends keyof Flags>(key: K, val: Flags[K], message = "Saved") {
    const res = await setFlag(key, val);
    if (!res.ok) {
      toast(res.error ?? "Couldn't save setting", { bad: true });
      return false;
    }
    toast(message);
    return true;
  }

  async function saveNumberFlag(
    key: "signupBonus" | "bounceDays",
    raw: string,
    original: number,
    input: HTMLInputElement,
  ) {
    const parsed = Number(raw);
    const next =
      key === "signupBonus"
        ? Math.max(0, Math.min(1000, Number.isFinite(parsed) ? Math.round(parsed) : original))
        : Math.max(1, Math.min(90, Number.isFinite(parsed) ? Math.round(parsed) : original));
    input.value = String(next);
    if (next === original) return;
    const ok = await apply(key, next);
    if (!ok) input.value = String(original);
  }

  return (
    <>
      <PageHeader
        title="Platform settings"
        desc="Business rules and feature switches. Every change is saved to the database and logged."
      />

      <div className="grid-2">
        <Card>
          <CardHd title="Growth levers" />
          <CardBd>
            <div className="stack">
              <Field
                label="Sign-up bonus credits"
                htmlFor="sb"
                hint="Used by the database trigger when a new account is created."
              >
                <Input
                  key={`signup-${flags.signupBonus}`}
                  id="sb"
                  type="number"
                  min={0}
                  max={1000}
                  defaultValue={flags.signupBonus}
                  onBlur={(e) => {
                    const input = e.currentTarget;
                    void saveNumberFlag("signupBonus", input.value, flags.signupBonus, input);
                  }}
                />
              </Field>
              <FlagSwitch
                flag="exitOffer"
                title="Exit-intent sample offer"
                desc="Reserved for the marketing site; not wired into a popup yet."
                checked={flags.exitOffer}
                onChange={(v) => void apply("exitOffer", v)}
              />
              <FlagSwitch
                flag="selfServeRefund"
                title="Self-serve bounce refunds"
                desc="Controls whether customers can report a bounced contact and get the credit back."
                checked={flags.selfServeRefund}
                onChange={(v) => void apply("selfServeRefund", v)}
              />
              <Field label="Bounce refund window (days)" htmlFor="bd">
                <Input
                  key={`bounce-${flags.bounceDays}`}
                  id="bd"
                  type="number"
                  min={1}
                  max={90}
                  defaultValue={flags.bounceDays}
                  onBlur={(e) => {
                    const input = e.currentTarget;
                    void saveNumberFlag("bounceDays", input.value, flags.bounceDays, input);
                  }}
                />
              </Field>
            </div>
          </CardBd>
        </Card>

        <Card>
          <CardHd title="Features" />
          <CardBd>
            <div className="stack">
              <FlagSwitch
                flag="whatsapp"
                title="WhatsApp number flag"
                desc="Reserved for search filters; the current search UI does not read this flag yet."
                checked={flags.whatsapp}
                onChange={(v) => void apply("whatsapp", v)}
              />
              <FlagSwitch
                flag="api"
                title="Public API"
                desc="Reserved for future API keys; no public API is connected yet."
                checked={flags.api}
                onChange={(v) => void apply("api", v)}
              />
              <FlagSwitch
                flag="requireMfaStaff"
                title="Require 2FA for staff"
                desc="Admins without two-factor are sent to Security settings before using the console."
                checked={flags.requireMfaStaff}
                onChange={(v) => void apply("requireMfaStaff", v)}
              />
              <FlagSwitch
                flag="maintenance"
                title="Maintenance mode"
                desc="Pauses customer unlocks and shows a maintenance banner in the console."
                checked={flags.maintenance}
                onChange={(v) => {
                  if (v) {
                    setMaintenanceOpen(true);
                    return;
                  }
                  void apply("maintenance", false);
                }}
              />
            </div>
          </CardBd>
        </Card>
      </div>

      <Card>
        <CardHd title="Payment providers" />
        <ul className="list">
          {PROVIDERS.map(([name, status]) => (
            <li key={name}>
              <Icon name="card" />
              <b className="grow">{name}</b>
              <StatusBadge status={status} />
            </li>
          ))}
        </ul>
        <CardFt>
          <span className="hint">
            No online payment provider is connected in this build. JazzCash, Easypaisa and bank
            transfer orders are verified manually in Payments. Provider keys belong in server
            environment variables, never on this page.
          </span>
        </CardFt>
      </Card>

      <ConfirmDialog
        open={maintenanceOpen}
        onOpenChange={setMaintenanceOpen}
        title="Turn on maintenance mode?"
        desc="Customers can still log in and search, but unlocks are paused until you turn it off."
        ok="Turn on"
        danger
        onOk={async () => {
          const ok = await apply("maintenance", true, "Maintenance mode is on");
          if (ok) setMaintenanceOpen(false);
        }}
      />
    </>
  );
}

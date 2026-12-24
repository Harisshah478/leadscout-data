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
  ["Card (hosted checkout)", "Connected"],
  ["JazzCash", "Connected"],
  ["Easypaisa", "Connected"],
  ["Bank transfer (manual reconcile)", "Active"],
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

  return (
    <>
      <PageHeader
        title="Platform settings"
        desc="Business rules and feature switches. Every change is logged."
      />

      <div className="grid-2">
        <Card>
          <CardHd title="Growth levers" />
          <CardBd>
            <div className="stack">
              <Field
                label="Sign-up bonus credits"
                htmlFor="sb"
                hint="Currently promised on the website as 100. Change the site copy too."
              >
                <Input
                  id="sb"
                  type="number"
                  min={0}
                  max={1000}
                  value={flags.signupBonus}
                  onChange={(e) => {
                    const v = Math.max(0, +e.target.value || 0);
                    setFlag("signupBonus", v);
                    toast("Sign-up bonus saved");
                  }}
                />
              </Field>
              <FlagSwitch
                flag="exitOffer"
                title="Exit-intent sample offer"
                desc="Offer a free 25-contact sample when visitors try to leave."
                checked={flags.exitOffer}
                onChange={(v) => {
                  setFlag("exitOffer", v);
                  toast("Saved");
                }}
              />
              <FlagSwitch
                flag="selfServeRefund"
                title="Self-serve bounce refunds"
                desc="Customers can return a bounced contact's credit themselves."
                checked={flags.selfServeRefund}
                onChange={(v) => {
                  setFlag("selfServeRefund", v);
                  toast("Saved");
                }}
              />
              <Field label="Bounce refund window (days)" htmlFor="bd">
                <Input
                  id="bd"
                  type="number"
                  min={1}
                  max={90}
                  value={flags.bounceDays}
                  onChange={(e) => {
                    const v = Math.max(1, +e.target.value || 30);
                    setFlag("bounceDays", v);
                    toast("Saved");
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
                desc="Show the WhatsApp badge on mobile numbers."
                checked={flags.whatsapp}
                onChange={(v) => {
                  setFlag("whatsapp", v);
                  toast("Saved");
                }}
              />
              <FlagSwitch
                flag="api"
                title="Public API"
                desc="Allow Growth and Business keys to call the API."
                checked={flags.api}
                onChange={(v) => {
                  setFlag("api", v);
                  toast("Saved");
                }}
              />
              <FlagSwitch
                flag="requireMfaStaff"
                title="Require 2FA for staff"
                desc="Staff can't open the console without two-factor."
                checked={flags.requireMfaStaff}
                onChange={(v) => {
                  setFlag("requireMfaStaff", v);
                  toast("Saved");
                }}
              />
              <FlagSwitch
                flag="maintenance"
                title="Maintenance mode"
                desc="Shows a banner and pauses unlocks and payments."
                checked={flags.maintenance}
                onChange={(v) => {
                  if (v) {
                    setMaintenanceOpen(true);
                    return;
                  }
                  setFlag("maintenance", false);
                  toast("Saved");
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
              <button
                className="btn btn--ghost btn--sm"
                type="button"
                onClick={() => toast("Provider keys live in server environment variables.")}
              >
                Configure
              </button>
            </li>
          ))}
        </ul>
        <CardFt>
          <span className="hint">
            Prototype: providers are not wired. Keys live in server environment variables, never in
            this page.
          </span>
        </CardFt>
      </Card>

      <ConfirmDialog
        open={maintenanceOpen}
        onOpenChange={setMaintenanceOpen}
        title="Turn on maintenance mode?"
        desc="Customers can still log in and search, but unlocks and payments pause until you turn it off."
        ok="Turn on"
        danger
        onOk={() => {
          setFlag("maintenance", true);
          setMaintenanceOpen(false);
          toast("Maintenance mode is on");
        }}
      />
    </>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { useActions } from "@/components/app/actions";
import { ConfirmDialog, Modal } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Input } from "@/components/ui/form";
import { Icon, type IconName } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { useSession } from "@/stores/session";
import { useWorkspace, type ApiKey } from "@/stores/workspace";

const INT: [id: string, name: string, desc: string, icon: IconName][] = [
  ["hubspot", "HubSpot", "Push contacts and companies, avoid duplicates.", "building"],
  ["zoho", "Zoho CRM", "Sync leads with owner assignment.", "layers"],
  ["sheets", "Google Sheets", "Send any list to a live sheet.", "file"],
  ["salesforce", "Salesforce", "Create leads or contacts on export.", "globe"],
  ["zapier", "Zapier", "Trigger 6,000+ apps on new unlocks.", "bolt"],
  ["webhook", "Webhooks", "POST every unlock to your endpoint.", "link"],
];

export function IntegrationsView() {
  const toast = useToast();
  const { done } = useActions();
  const user = useSession((s) => s.user);
  const integr = useWorkspace((s) => s.integr);
  const keys = useWorkspace((s) => s.keys);
  const [disconnect, setDisconnect] = useState<(typeof INT)[number] | null>(null);
  const [revoke, setRevoke] = useState<ApiKey | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [raw, setRaw] = useState<string | null>(null);

  const planId = user?.plan || "free";

  return (
    <>
      <PageHeader
        title="API & integrations"
        desc="Connect LeadScout to the tools your team already uses."
      />
      <div className="grid-3">
        {INT.map(([id, name, desc, icon]) => {
          const on = !!integr[id];
          return (
            <section className="card" key={id}>
              <div className="card__bd stack">
                <div className="row">
                  <span className="feature__ico">
                    <Icon name={icon} />
                  </span>
                  <b className="grow">{name}</b>
                  {on && <StatusBadge status="Connected" />}
                </div>
                <p className="sub">{desc}</p>
                <button
                  className={`btn ${on ? "btn--secondary" : "btn--primary"}`}
                  type="button"
                  onClick={() => {
                    if (on) setDisconnect([id, name, desc, icon]);
                    else {
                      useWorkspace.getState().toggleIntegr(id);
                      done("integrate");
                      useWorkspace.getState().log(`Connected ${name}`, "plug");
                      toast(`${name} connected (demo)`);
                    }
                  }}
                >
                  {on ? "Disconnect" : "Connect"}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      <section className="card">
        <div className="card__hd">
          <h2 className="grow">API keys</h2>
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => setCreateOpen(true)}
          >
            <Icon name="plus" size="sm" />
            Create key
          </button>
        </div>
        <div className="card__bd stack">
          {(planId === "free" || planId === "starter") && (
            <Callout tone="info" icon="key">
              <span>
                The API is included on Growth and Business. <Link href="/app/billing">Upgrade</Link>
              </span>
            </Callout>
          )}
          {keys.length ? (
            keys.map((k) => (
              <div className="keyrow" key={k.id}>
                <code>{k.pre}••••••••••••••••</code>
                <span className="muted hide-sm" style={{ fontSize: 12.5 }}>
                  {k.name} · used {k.last}
                </span>
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={() => setRevoke(k)}
                >
                  Revoke
                </button>
              </div>
            ))
          ) : (
            <p className="muted">No keys yet.</p>
          )}
          <h3 style={{ fontSize: 14 }}>Quick start</h3>
          <div className="code">
            <span className="c"># Find people (preview, free)</span>
            {"\n"}curl https://api.leadscout.example/v1/people/search \{"\n"}
            {"  "}-H <span className="s">&quot;Authorization: Bearer $LEADSCOUT_KEY&quot;</span> \
            {"\n"}
            {"  "}-d{" "}
            <span className="s">
              &apos;{"{"}&quot;title&quot;:&quot;Marketing
              Manager&quot;,&quot;city&quot;:&quot;Lahore&quot;{"}"}&apos;
            </span>
            {"\n\n"}
            <span className="c"># Unlock (1 credit each)</span>
            {"\n"}curl -X POST https://api.leadscout.example/v1/people/
            <span className="k">{"{id}"}</span>/unlock
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={!!disconnect}
        onOpenChange={(o) => {
          if (!o) setDisconnect(null);
        }}
        title={disconnect ? `Disconnect ${disconnect[1]}?` : ""}
        desc={
          disconnect
            ? `Existing synced records stay in ${disconnect[1]}. New exports stop syncing.`
            : ""
        }
        ok="Disconnect"
        danger
        onOk={() => {
          if (!disconnect) return;
          useWorkspace.getState().toggleIntegr(disconnect[0]);
          setDisconnect(null);
        }}
      />

      <ConfirmDialog
        open={!!revoke}
        onOpenChange={(o) => {
          if (!o) setRevoke(null);
        }}
        title="Revoke this key?"
        desc="Apps using it stop working immediately. This can't be undone."
        ok="Revoke key"
        danger
        onOk={() => {
          if (!revoke) return;
          useWorkspace.setState((s) => ({ keys: s.keys.filter((k) => k.id !== revoke.id) }));
          setRevoke(null);
          toast("Key revoked");
        }}
      />

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create API key"
        ok="Create"
        onOk={() => {
          const name = keyName.trim() || "Key";
          const bytes = crypto.getRandomValues(new Uint8Array(18));
          const secret =
            "ls_live_" + Array.from(bytes, (b) => ("0" + b.toString(16)).slice(-2)).join("");
          useWorkspace.setState((s) => ({
            keys: [
              {
                id: `k${Date.now()}`,
                name,
                pre: secret.slice(0, 12),
                created: Date.now(),
                last: "never",
              },
              ...s.keys,
            ],
          }));
          setCreateOpen(false);
          setKeyName("");
          setRaw(secret);
        }}
      >
        <div className="field">
          <label htmlFor="kn">Name</label>
          <Input
            id="kn"
            placeholder="e.g. Zapier"
            maxLength={40}
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={!!raw}
        onOpenChange={(o) => {
          if (!o) setRaw(null);
        }}
        title="Copy your key now"
        desc="For your security we only show it once."
        cancel={false}
        ok="I've copied it"
        onOk={() => setRaw(null)}
      >
        <div className="keyrow">
          <code>{raw}</code>
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(raw ?? "");
              toast("Copied");
            }}
          >
            Copy
          </button>
        </div>
      </Modal>
    </>
  );
}

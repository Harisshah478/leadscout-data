"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Drawer } from "@/components/overlays/drawer";
import { Modal, ModalCallout } from "@/components/overlays/modal";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Field, Input, Progress, Select } from "@/components/ui/form";
import { ago, n } from "@/lib/format";
import { CHECK } from "@/lib/checklist";
import { companyOf, person } from "@/lib/contacts";
import { useWorkspace } from "@/stores/workspace";

/* ---------- CSV download (`download()` in js/app.js) ---------- */

const CSV_COLS = [
  "Name",
  "Title",
  "Company",
  "Domain",
  "Industry",
  "City",
  "Country",
  "Email",
  "Phone",
  "Email status",
  "Last verified (days)",
  "Source",
];

/** CSV-injection safe quoting. */
function q(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function downloadCsv(name: string, ids: string[], unlocked: Record<string, number>) {
  const rows = ids
    .map(person)
    .filter(Boolean)
    .map((p) => {
      const u = unlocked[p!.id];
      return [
        p!.name,
        p!.title,
        p!.company,
        p!.domain,
        p!.industry,
        p!.city,
        p!.country,
        u ? p!.email : "",
        u && p!.hasPhone ? p!.phone : "",
        p!.emailStatus,
        p!.verifiedDays,
        p!.source,
      ]
        .map(q)
        .join(",");
    });
  const lines = [CSV_COLS.map(q).join(","), ...rows];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv" }));
  a.download =
    name
      .replace(/[^\w -]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---------- context ---------- */

interface Actions {
  unlock: (ids: string[], after?: () => void) => void;
  addToList: (ids: string[]) => void;
  exportRows: (name: string, ids: string[]) => void;
  openPerson: (id: string) => void;
  /** Marks a checklist step done and awards its bonus credits. */
  done: (key: string) => void;
}

const Ctx = createContext<Actions>({
  unlock: () => {},
  addToList: () => {},
  exportRows: () => {},
  openPerson: () => {},
  done: () => {},
});

export const useActions = () => useContext(Ctx);

type Pending =
  | { kind: "unlock"; ids: string[]; after?: () => void }
  | { kind: "list"; ids: string[] }
  | { kind: "export"; name: string; ids: string[] }
  | { kind: "credits"; cost: number }
  | null;

export function ActionsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const credits = useWorkspace((s) => s.credits);
  const [pending, setPending] = useState<Pending>(null);
  const [personId, setPersonId] = useState<string | null>(null);

  const done = useCallback(
    (key: string) => {
      const st = useWorkspace.getState();
      if (st.check[key]) return;
      const item = CHECK.find((c) => c.key === key);
      st.stepDone(key, item?.reward ?? 0);
      if (item?.reward) toast(`Checklist step done: +${item.reward} bonus credits`);
    },
    [toast],
  );

  const unlock = useCallback(
    (ids: string[], after?: () => void) => {
      const st = useWorkspace.getState();
      const fresh = ids.filter((id) => !st.unlocked[id]);
      if (!fresh.length) {
        toast("Already unlocked. Viewing them again is free.");
        after?.();
        return;
      }
      if (fresh.length > st.credits) {
        setPending({ kind: "credits", cost: fresh.length });
        return;
      }
      setPending({ kind: "unlock", ids, after });
    },
    [toast],
  );

  const addToList = useCallback((ids: string[]) => setPending({ kind: "list", ids }), []);

  const exportRows = useCallback(
    (name: string, ids: string[]) => setPending({ kind: "export", name, ids }),
    [],
  );

  const openPerson = useCallback((id: string) => setPersonId(id), []);

  const value: Actions = { unlock, addToList, exportRows, openPerson, done };

  return (
    <Ctx.Provider value={value}>
      {children}

      {pending?.kind === "credits" && (
        <Modal
          open
          onOpenChange={() => setPending(null)}
          title="Not enough credits"
          desc={`Unlocking ${n(pending.cost)} contacts needs ${n(pending.cost)} credits. You have ${n(credits)}.`}
          ok="Buy credits"
          onOk={() => {
            setPending(null);
            router.push("/app/billing");
          }}
        />
      )}

      {pending?.kind === "unlock" && (
        <UnlockDialog
          ids={pending.ids}
          after={pending.after}
          onClose={() => setPending(null)}
          done={done}
        />
      )}

      {pending?.kind === "list" && (
        <ListDialog ids={pending.ids} onClose={() => setPending(null)} done={done} />
      )}

      {pending?.kind === "export" && (
        <ExportDialog
          name={pending.name}
          ids={pending.ids}
          onClose={() => setPending(null)}
          done={done}
        />
      )}

      {personId && (
        <PersonDrawer id={personId} onClose={() => setPersonId(null)} onOpenPerson={setPersonId} />
      )}
    </Ctx.Provider>
  );
}

/* ---------- dialogs ---------- */

function UnlockDialog({
  ids,
  after,
  onClose,
  done,
}: {
  ids: string[];
  after?: () => void;
  onClose: () => void;
  done: (key: string) => void;
}) {
  const toast = useToast();
  const credits = useWorkspace((s) => s.credits);
  const unlocked = useWorkspace((s) => s.unlocked);
  const fresh = ids.filter((id) => !unlocked[id]);
  const cost = fresh.length;
  const free = ids.length - cost;

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={`Unlock ${n(cost)} contact${cost > 1 ? "s" : ""}?`}
      desc={
        <>
          Uses <b>{n(cost)}</b> credit{cost > 1 ? "s" : ""}. You&apos;ll have {n(credits - cost)}{" "}
          left.
          {free ? ` ${free} already unlocked, no charge for those.` : ""}
        </>
      }
      ok={`Unlock for ${cost} credit${cost > 1 ? "s" : ""}`}
      onOk={() => {
        const st = useWorkspace.getState();
        const got = st.unlock(fresh);
        if (got < 0) return;
        st.log(`Unlocked ${got} contact${got > 1 ? "s" : ""}`, "eye");
        done("unlock");
        toast(`Unlocked ${got} contact${got > 1 ? "s" : ""}. ${n(st.credits - got)} credits left`, {
          undo: () => {
            const s2 = useWorkspace.getState();
            const left = { ...s2.unlocked };
            fresh.forEach((id) => delete left[id]);
            useWorkspace.setState({ unlocked: left, credits: s2.credits + got });
          },
        });
        onClose();
        after?.();
      }}
    >
      <ModalCallout>
        If any email bounces within 30 days, report it and the credit comes back.
      </ModalCallout>
    </Modal>
  );
}

function ListDialog({
  ids,
  onClose,
  done,
}: {
  ids: string[];
  onClose: () => void;
  done: (key: string) => void;
}) {
  const toast = useToast();
  const lists = useWorkspace((s) => s.lists);
  const [choice, setChoice] = useState(lists[0]?.id ?? "new");
  const [name, setName] = useState("");
  const [err, setErr] = useState(false);

  function save() {
    const st = useWorkspace.getState();
    let list = lists.find((l) => l.id === choice);
    if (choice === "new") {
      const nm = name.trim();
      if (!nm) {
        setErr(true);
        return;
      }
      st.addList(nm.slice(0, 80), []);
      list = useWorkspace.getState().lists[0];
    }
    if (!list) return;
    const before = list.ids.length;
    const ids2 = [...list.ids];
    ids.forEach((id) => {
      if (!ids2.includes(id)) ids2.push(id);
    });
    useWorkspace.setState({
      lists: useWorkspace
        .getState()
        .lists.map((l) => (l.id === list!.id ? { ...l, ids: ids2 } : l)),
    });
    done("list");
    const added = ids2.length - before;
    st.log(`Saved ${added} to ${list.name}`, "bookmark");
    toast(`Saved ${added} to “${list.name}”`);
    onClose();
  }

  return (
    <Modal open onOpenChange={onClose} title={`Save ${ids.length} to a list`} ok="Save" onOk={save}>
      <div className="stack">
        <Field label="List" htmlFor="lst">
          <Select id="lst" value={choice} onChange={(e) => setChoice(e.target.value)}>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.ids.length})
              </option>
            ))}
            <option value="new">+ New list…</option>
          </Select>
        </Field>
        {choice === "new" && (
          <Field
            label="New list name"
            htmlFor="nln"
            error={err ? "Give the list a name." : undefined}
          >
            <Input
              id="nln"
              maxLength={80}
              value={name}
              aria-invalid={err || undefined}
              onChange={(e) => {
                setName(e.target.value);
                setErr(false);
              }}
            />
          </Field>
        )}
        <p className="hint">Saving doesn&apos;t use credits.</p>
      </div>
    </Modal>
  );
}

function ExportDialog({
  name,
  ids,
  onClose,
  done,
}: {
  name: string;
  ids: string[];
  onClose: () => void;
  done: (key: string) => void;
}) {
  const toast = useToast();
  const [fmt, setFmt] = useState("CSV");

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={`Export ${n(ids.length)} records`}
      desc="Exports of unlocked contacts are free. Locked contacts are exported without email and phone."
      ok="Export"
      onOk={() => {
        const st = useWorkspace.getState();
        const lk = ids.filter((id) => st.unlocked[id]).length;
        if (fmt === "CSV") downloadCsv(name, ids, st.unlocked);
        useWorkspace.setState({
          exports: [
            {
              id: "e" + Date.now(),
              name,
              rows: ids.length,
              fmt: fmt.split(" ")[0],
              ts: Date.now(),
            },
            ...st.exports,
          ],
        });
        st.log(`Exported ${ids.length} records to ${fmt}`, "download");
        done("export");
        toast(
          fmt === "CSV"
            ? `Downloaded ${ids.length} rows (${lk} with contact details)`
            : `Sent ${ids.length} rows to ${fmt}`,
        );
        onClose();
      }}
    >
      <Field label="Format" htmlFor="fmt">
        <Select id="fmt" value={fmt} onChange={(e) => setFmt(e.target.value)}>
          <option>CSV</option>
          <option>Excel (.xlsx)</option>
          <option>Google Sheets</option>
          <option>HubSpot</option>
        </Select>
      </Field>
    </Modal>
  );
}

/* ---------- person drawer ---------- */

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div
      className="row row--between"
      style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }}
    >
      <span className="muted">{k}</span>
      <span style={{ textAlign: "right" }}>{v}</span>
    </div>
  );
}

function PersonDrawer({
  id,
  onClose,
  onOpenPerson,
}: {
  id: string;
  onClose: () => void;
  onOpenPerson: (id: string) => void;
}) {
  const toast = useToast();
  const { unlock, addToList } = useActions();
  const unlocked = useWorkspace((s) => s.unlocked);
  const bounced = useWorkspace((s) => s.bounced);

  const p = person(id);
  if (!p) return null;
  const co = companyOf(p);
  const u = unlocked[id];

  return (
    <Drawer
      open
      onOpenChange={onClose}
      label={p.name}
      head={
        <div className="row">
          <Avatar name={p.name} large />
          <div>
            <h2 style={{ fontSize: 17 }}>{p.name}</h2>
            <p className="muted">
              {p.title} · {p.company}
            </p>
          </div>
        </div>
      }
      foot={
        u ? (
          <>
            <button
              className="btn btn--primary grow"
              type="button"
              onClick={() => {
                onClose();
                addToList([id]);
              }}
            >
              <Icon name="bookmark" />
              Save to list
            </button>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(p.email);
                toast("Email copied");
              }}
            >
              <Icon name="copy" />
              Copy email
            </button>
          </>
        ) : (
          <>
            <button
              className="btn btn--primary grow"
              type="button"
              onClick={() => {
                onClose();
                unlock([id], () => onOpenPerson(id));
              }}
            >
              <Icon name="eye" />
              Unlock for 1 credit
            </button>
            <button
              className="btn btn--secondary"
              type="button"
              onClick={() => {
                onClose();
                addToList([id]);
              }}
            >
              Save
            </button>
          </>
        )
      }
    >
      {p.changedJob && (
        <div className="callout callout--info" style={{ marginBottom: 14 }}>
          <Icon name="bolt" />
          <span>Recently changed jobs. Good moment to reach out.</span>
        </div>
      )}

      <h3 style={{ fontSize: 13, marginBottom: 4 }}>Contact</h3>
      <Row
        k="Email"
        v={
          u ? (
            <span className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
              <span className="mono">{p.email}</span>
              <StatusBadge status={p.emailStatus} />
            </span>
          ) : (
            <span className="masked">
              {p.email.slice(0, 2)}•••••@{p.domain}
            </span>
          )
        }
      />
      <Row
        k="Phone"
        v={
          p.hasPhone ? (
            <span className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
              <span className="mono">{u ? p.phone : `${p.phone.slice(0, 6)} ••• ••••`}</span>
              {p.hasWhatsApp && <span className="badge badge--ok">WhatsApp</span>}
            </span>
          ) : (
            <span className="muted">Not available</span>
          )
        }
      />
      <Row
        k="LinkedIn"
        v={
          u ? (
            <span className="mono">{p.linkedin}</span>
          ) : (
            <span className="masked">linkedin.com/in/•••••</span>
          )
        }
      />

      <h3 style={{ fontSize: 13, margin: "18px 0 4px" }}>Data quality</h3>
      <Row k="Last verified" v={ago(p.verifiedDays)} />
      <Row
        k="Confidence"
        v={
          <span className="row" style={{ gap: 8, justifyContent: "flex-end" }}>
            <Progress value={p.confidence} tone="ok" width={80} />
            <b className="mono">{p.confidence}</b>
          </span>
        }
      />
      <Row k="Source" v={p.source} />

      <h3 style={{ fontSize: 13, margin: "18px 0 4px" }}>Company</h3>
      <Row k="Industry" v={co?.industry ?? "–"} />
      <Row k="Size" v={`${co?.size ?? "–"} employees`} />
      <Row k="Location" v={co ? `${co.city}, ${co.country}` : "–"} />
      <Row k="Website" v={<span className="mono">{co?.domain ?? "–"}</span>} />
      <Row
        k="Signals"
        v={
          co ? (
            <>
              {co.hiring && <span className="badge badge--info">Hiring</span>}
              {co.hiring && co.funding && " "}
              {co.funding && <span className="badge badge--brand">{co.funding}</span>}
              {!co.hiring && !co.funding && "–"}
            </>
          ) : (
            "–"
          )
        }
      />

      {u && (
        <p style={{ marginTop: 16 }}>
          <button
            className="link-btn"
            type="button"
            onClick={() => {
              if (bounced[id]) {
                toast("Already reported. The credit was returned.");
                return;
              }
              const st = useWorkspace.getState();
              st.markBounced(id);
              st.addCredits(1);
              st.log(`Bounce reported for ${p.name}: +1 credit`, "refresh");
              toast("Thanks. 1 credit returned");
              onClose();
            }}
          >
            Email bounced? Report it and get the credit back
          </button>
        </p>
      )}
    </Drawer>
  );
}

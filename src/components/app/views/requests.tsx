"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { Callout, Input, Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { n, rs } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage, text } from "@/lib/supabase/queries";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";

interface RequestRow {
  id: string;
  what: string;
  count: number;
  status: string;
  progress: number;
  fmt: string;
  created: number;
}

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return "fr_" + crypto.randomUUID().replace(/-/g, "").slice(0, 18);
    }
  } catch {
    // fall through
  }
  return "fr_" + Date.now().toString(36);
}

export function RequestsView() {
  const toast = useToast();
  const user = useSession((s) => s.user);
  const userId = user?.id;
  const [who, setWho] = useState("");
  const [count, setCount] = useState(500);
  const [fmt, setFmt] = useState("CSV");
  const [bad, setBad] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [state, setState] = useState<{ loading: boolean; error: string | null }>({
    loading: true,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !userId) return;
    let alive = true;
    supabase
      .from("fulfilment_requests")
      .select("id,what,count,status,progress,extra,created_at")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setState({ loading: false, error: errorMessage(error) });
          return;
        }
        setRows(
          ((data ?? []) as Record<string, unknown>[]).map((row) => {
            const extra = (row.extra ?? {}) as Record<string, unknown>;
            const created = Date.parse(text(row.created_at));
            return {
              id: text(row.id),
              what: text(row.what),
              count: Number(row.count) || 0,
              status: text(row.status, "New"),
              progress: Number(row.progress) || 0,
              fmt: text(extra.fmt, "CSV"),
              created: Number.isFinite(created) ? created : 0,
            };
          }),
        );
        setState({ loading: false, error: null });
      });
    return () => {
      alive = false;
    };
  }, [userId, reloadKey]);

  const value = Math.max(0, +count || 0);

  async function submit() {
    if (who.trim().length < 10) {
      setBad(true);
      toast("Describe the audience in a sentence or two", { bad: true });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !userId) {
      toast("Sign in again to place a request.", { bad: true });
      return;
    }
    setSaving(true);
    const id = newId();
    const now = Date.now();
    const { error } = await supabase.from("fulfilment_requests").insert({
      id,
      owner_id: userId,
      org: user?.company ?? "",
      what: who.trim(),
      count: value,
      due: 2,
      status: "New",
      progress: 0,
      extra: { fmt },
      created_at: new Date(now).toISOString(),
    });
    setSaving(false);
    if (error) {
      toast(`Couldn't save the request: ${errorMessage(error)}`, { bad: true });
      return;
    }
    setRows((prev) => [
      {
        id,
        what: who.trim(),
        count: value,
        status: "New",
        progress: 0,
        fmt,
        created: now,
      },
      ...prev,
    ]);
    useWorkspace.getState().log(`Requested a done-for-you list of ${value}`, "inbox");
    toast("Request saved. Our team will confirm scope and delivery.");
    setWho("");
    setBad(false);
  }

  return (
    <>
      <PageHeader
        title="Done-for-you lists"
        desc="Tell us who you need. Our team sources, verifies and delivers the list in 1–2 business days at Rs 1 per contact."
      />
      <div className="grid-main">
        <section className="card">
          <form
            className="card__bd stack"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <div className="field">
              <label htmlFor="rw">Who should be on the list?</label>
              <textarea
                className="textarea"
                id="rw"
                placeholder="e.g. Purchase managers at garment exporters in Sialkot and Lahore, 50+ employees"
                required
                aria-invalid={bad || undefined}
                value={who}
                onChange={(e) => {
                  setWho(e.target.value);
                  setBad(false);
                }}
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="rc">How many contacts?</label>
                <Input
                  id="rc"
                  type="number"
                  min={50}
                  max={20000}
                  step={50}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="rf">Delivery format</label>
                <Select id="rf" value={fmt} onChange={(e) => setFmt(e.target.value)}>
                  <option>CSV</option>
                  <option>Excel</option>
                  <option>Google Sheets</option>
                </Select>
              </div>
            </div>
            <Callout icon="coins">
              <span>
                Estimated <b>{rs(value)}</b> for {n(value)} verified contacts. You only pay for
                contacts delivered.
              </span>
            </Callout>
            <button className="btn btn--primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Place request"}
            </button>
          </form>
        </section>
        <section className="card">
          <div className="card__hd">
            <h2>Your requests</h2>
          </div>
          {state.loading ? (
            <p className="muted" style={{ padding: "14px 18px" }}>
              Loading requests…
            </p>
          ) : state.error ? (
            <EmptyState
              icon="help"
              title="Couldn't load your requests"
              desc={state.error}
              action={
                <button
                  className="btn btn--secondary"
                  type="button"
                  onClick={() => {
                    setState({ loading: true, error: null });
                    setReloadKey((k) => k + 1);
                  }}
                >
                  Try again
                </button>
              }
            />
          ) : rows.length ? (
            <ul className="list">
              {rows.map((r) => (
                <li key={r.id}>
                  <div className="grow">
                    <b>{r.what}</b>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {n(r.count)} contacts · {r.fmt}
                    </div>
                    {r.status !== "Delivered" && r.progress > 0 && (
                      <div className="progress" style={{ marginTop: 6 }}>
                        <i style={{ width: `${Math.min(100, r.progress)}%` }} />
                      </div>
                    )}
                  </div>
                  <span
                    className={
                      r.status === "Delivered"
                        ? "badge badge--ok"
                        : r.status === "Verifying"
                          ? "badge badge--info"
                          : "badge badge--warn"
                    }
                  >
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="inbox"
              title="No requests yet"
              desc="Describe the audience you need and we'll confirm scope before sourcing."
            />
          )}
        </section>
      </div>
    </>
  );
}

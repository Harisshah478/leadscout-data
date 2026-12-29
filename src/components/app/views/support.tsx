"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { StatusBadge } from "@/components/ui/badge";
import { Callout, Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { errorMessage, text } from "@/lib/supabase/queries";
import { useSession } from "@/stores/session";

const TOPICS = ["General", "Billing", "Data quality", "Account", "Bug"];

interface TicketRow {
  id: string;
  subject: string;
  status: string;
  message: string;
  reply: string;
}

function toTicket(row: Record<string, unknown>): TicketRow {
  const extra = (row.extra ?? {}) as Record<string, unknown>;
  return {
    id: text(row.id),
    subject: text(row.subject),
    status: text(row.status, "Open"),
    message: text(extra.message),
    reply: text(extra.reply),
  };
}

export function SupportView() {
  const toast = useToast();
  const user = useSession((s) => s.user);
  const userId = user?.id;
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<TicketRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !userId) return;
    let alive = true;
    supabase
      .from("tickets")
      .select("id,subject,status,extra")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data, error: loadError }) => {
        if (!alive) return;
        if (loadError) setError(errorMessage(loadError));
        else setRows(((data ?? []) as Record<string, unknown>[]).map(toTicket));
      });
    return () => {
      alive = false;
    };
  }, [userId]);

  async function submit() {
    if (subject.trim().length < 3 || message.trim().length < 10) {
      toast("Add a subject and a sentence or two about the problem", { bad: true });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !userId) {
      toast("Sign in again to contact support.", { bad: true });
      return;
    }
    setSaving(true);
    const row = {
      id: "tk_" + crypto.randomUUID().replace(/-/g, "").slice(0, 12),
      owner_id: userId,
      org: user?.company ?? "",
      subject: subject.trim(),
      pri: "Medium",
      status: "Open",
      tag: topic,
      extra: { message: message.trim() },
    };
    const { error: saveError } = await supabase.from("tickets").insert(row);
    setSaving(false);
    if (saveError) {
      toast(`Couldn't send your message: ${errorMessage(saveError)}`, { bad: true });
      return;
    }
    setRows((prev) => [toTicket(row), ...(prev ?? [])]);
    setSubject("");
    setMessage("");
    toast("Message sent. The reply will appear on this page.");
  }

  return (
    <>
      <PageHeader title="Support" desc="Ask us anything. Replies appear on this page." />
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
            <Field label="Subject" htmlFor="ts">
              <Input
                id="ts"
                maxLength={120}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </Field>
            <Field label="Topic" htmlFor="tt">
              <Select id="tt" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="How can we help?" htmlFor="tm">
              <Textarea
                id="tm"
                maxLength={4000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </Field>
            <button className="btn btn--primary" type="submit" disabled={saving}>
              {saving ? "Sending…" : "Send message"}
            </button>
          </form>
        </section>
        <section className="card">
          <div className="card__hd">
            <h2>Your messages</h2>
          </div>
          {error ? (
            <EmptyState icon="help" title="Couldn't load your messages" desc={error} />
          ) : rows === null ? (
            <p className="muted" style={{ padding: "14px 18px" }}>
              Loading messages…
            </p>
          ) : rows.length ? (
            <ul className="list">
              {rows.map((t) => (
                <li key={t.id}>
                  <div className="grow">
                    <div className="row row--between">
                      <b>{t.subject}</b>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="muted" style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>
                      {t.message}
                    </p>
                    {t.reply && (
                      <Callout style={{ marginTop: 8 }}>
                        <span style={{ whiteSpace: "pre-wrap" }}>
                          <b>LeadScout:</b> {t.reply}
                        </span>
                      </Callout>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="inbox" title="No messages yet" desc="Your conversations with us will appear here." />
          )}
        </section>
      </div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useActions } from "@/components/app/actions";
import { Avatar } from "@/components/ui/avatar";
import { CardBd, CardHd, Kpi, Kpis, Spark } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Progress } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { CHECK } from "@/lib/checklist";
import { n } from "@/lib/format";
import { fetchJobChanges } from "@/lib/supabase/queries";
import type { Person } from "@/lib/types";
import { useSession } from "@/stores/session";
import { useWorkspace } from "@/stores/workspace";
import { useToast } from "@/components/overlays/toast";

const noopSubscribe = () => () => {};

function unlockSpark(unlocked: Record<string, number>): number[] {
  const stamps = Object.values(unlocked).filter((ts) => Number.isFinite(ts) && ts > 0);
  if (!stamps.length) return [];
  const day = 864e5;
  const latest = Math.max(...stamps);
  const buckets = Array.from({ length: 12 }, () => 0);
  for (const ts of stamps) {
    const idx = 11 - Math.floor((latest - ts) / day);
    if (idx >= 0 && idx < 12) buckets[idx] += 1;
  }
  return buckets;
}

function greeting(hour: number): string {
  if (hour < 0) return "";
  if (hour < 12) return "Good morning, ";
  if (hour < 18) return "Good afternoon, ";
  return "Good evening, ";
}

export function HomeView() {
  const router = useRouter();
  const toast = useToast();
  const { openPerson } = useActions();
  const user = useSession((s) => s.user);
  const credits = useWorkspace((s) => s.credits);
  const unlocked = useWorkspace((s) => s.unlocked);
  const lists = useWorkspace((s) => s.lists);
  const saved = useWorkspace((s) => s.saved);
  const activity = useWorkspace((s) => s.activity);
  const exportsCount = useWorkspace((s) => s.exports.length);
  const check = useWorkspace((s) => s.check);
  const sampleNote = useWorkspace((s) => s.sampleNote);
  const planId = user?.plan || "free";

  const [q, setQ] = useState("");
  const [jobChanges, setJobChanges] = useState<Person[]>([]);
  const [jobState, setJobState] = useState<{ loading: boolean; error: string | null }>({
    loading: true,
    error: null,
  });

  useEffect(() => {
    let alive = true;
    fetchJobChanges(3).then((res) => {
      if (!alive) return;
      setJobChanges(res.rows);
      setJobState({ loading: false, error: res.error });
    });
    return () => {
      alive = false;
    };
  }, []);

  // The server renders without the greeting so hydration matches, then the
  // browser fills it in with its own clock.
  const hour = useSyncExternalStore(
    noopSubscribe,
    () => new Date().getHours(),
    () => -1,
  );

  useEffect(() => {
    if (!user?.sample || sampleNote) return;
    useWorkspace.setState({ sampleNote: true });
    toast(
      "Your free 25-contact sample is being prepared. We'll email it within 1–2 business days.",
    );
  }, [user?.sample, sampleNote, toast]);

  const first = user?.name.split(" ")[0] ?? "";
  const unlockedCount = Object.keys(unlocked).length;
  const spark = unlockSpark(unlocked);
  const savedContacts = lists.reduce((a, l) => a + l.ids.length, 0);
  const steps = CHECK.filter((c) => check[c.key]).length;

  return (
    <>
      <PageHeader
        title={`${greeting(hour)}${first}`}
        desc={`Here's what's happening in ${user?.company ?? ""}.`}
        actions={
          <>
            <Link className="btn btn--secondary" href="/app/enrich">
              <Icon name="upload" />
              Enrich a file
            </Link>
            <Link className="btn btn--primary" href="/app/search">
              <Icon name="search" />
              New search
            </Link>
          </>
        }
      />

      <form
        className="card"
        role="search"
        style={{ padding: 14, display: "flex", gap: 10, flexWrap: "wrap" }}
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/app/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <span className="input-wrap grow" style={{ minWidth: 220 }}>
          <Icon name="sparkle" />
          <input
            className="input"
            style={{ height: 44, fontSize: 15 }}
            id="qsq"
            placeholder="Describe who you want to reach, e.g. CFOs at pharma companies in Karachi"
            aria-label="Describe who you want to reach"
            data-primary-search
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </span>
        <button className="btn btn--primary btn--lg" type="submit">
          Find people
        </button>
      </form>

      <Kpis>
        <Kpi
          label="Credits left"
          value={n(credits)}
          icon="coins"
          foot={<Link href="/app/billing">Top up</Link>}
        />
        <Kpi
          label="Contacts unlocked"
          value={n(unlockedCount)}
          icon="eye"
          foot={spark.length ? <Spark data={spark} /> : "all time"}
        />
        <Kpi
          label="Saved lists"
          value={lists.length}
          icon="list"
          foot={`${n(savedContacts)} contacts`}
        />
        <Kpi
          label="Exports"
          value={n(exportsCount)}
          icon="download"
          foot={
            <Link href="/app/exports">
              <span className="muted">View exports</span>
            </Link>
          }
        />
      </Kpis>

      <div className="grid-main">
        <div className="stack">
          {steps < CHECK.length && (
            <section className="card">
              <div className="card__hd">
                <h2 className="grow">Get set up</h2>
                <span className="muted num">
                  {steps}/{CHECK.length}
                </span>
              </div>
              <div style={{ padding: "14px 18px 4px" }}>
                <Progress value={Math.round((steps / CHECK.length) * 100)} tone="ok" />
                <p className="hint" style={{ marginTop: 8 }}>
                  Finish these to earn up to 45 bonus credits.
                </p>
              </div>
              <ul className="checklist">
                {CHECK.map((c) => (
                  <li key={c.key} className={check[c.key] ? "is-done" : ""}>
                    <span className="tick">
                      <Icon name="check" size="sm" />
                    </span>
                    <Link className="t" href={c.go}>
                      {c.text}
                    </Link>
                    {c.reward ? <span className="reward">+{c.reward} credits</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <CardHd
              title="Saved searches"
              actions={
                <Link className="btn btn--ghost btn--sm" href="/app/search">
                  New
                </Link>
              }
            />
            {saved.length ? (
              <ul className="list">
                {saved.map((s) => (
                  <li key={s.id}>
                    <Icon name="bookmark" />
                    <Link className="grow" href={`/app/search?q=${encodeURIComponent(s.q)}`}>
                      <b>{s.name}</b>
                    </Link>
                    {s.newCount ? (
                      <span className="badge badge--brand">{s.newCount} new</span>
                    ) : null}
                    {s.alerts ? (
                      <span className="tip" data-tip="Weekly alert on">
                        <Icon name="bell" size="sm" />
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="bookmark"
                title="No saved searches"
                desc="Save a search to get alerts when new matching contacts appear."
              />
            )}
          </section>
        </div>

        <div className="stack">
          {planId === "free" && (
            <section
              className="card"
              style={{ background: "var(--ink)", border: 0, color: "#c4d2e3" }}
            >
              <CardBd>
                <div className="stack">
                  <span className="badge badge--brand" style={{ justifySelf: "start" }}>
                    Save 20% yearly
                  </span>
                  <h2 style={{ color: "#fff", fontSize: 18 }}>
                    Get 40,000 credits a month on Growth
                  </h2>
                  <p>WhatsApp-ready numbers, and unused credits roll over. Rs 0.37 per contact.</p>
                  <Link className="btn btn--primary" href="/app/billing">
                    See plans
                  </Link>
                </div>
              </CardBd>
            </section>
          )}

          <section className="card">
            <div className="card__hd">
              <h2 className="grow">Job changes</h2>
              {jobChanges.length > 0 && (
                <span className="badge badge--info">{jobChanges.length}</span>
              )}
            </div>
            {jobState.loading ? (
              <p className="hint" style={{ padding: "12px 18px" }}>
                Checking recent job changes…
              </p>
            ) : jobState.error ? (
              <EmptyState
                icon="help"
                title="Couldn't load job changes"
                desc={jobState.error}
              />
            ) : jobChanges.length ? (
              <ul className="list">
                {jobChanges.map((p) => (
                  <li key={p.id}>
                    <Avatar name={p.name} />
                    <div className="grow">
                      <b>{p.name}</b>
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        Now {p.title} at {p.company}
                      </div>
                    </div>
                    <button
                      className="btn btn--ghost btn--sm"
                      type="button"
                      onClick={() => openPerson(p.id)}
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="activity"
                title="No job changes yet"
                desc="We'll highlight contacts here as soon as they move roles."
              />
            )}
          </section>

          <section className="card">
            <CardHd title="Recent activity" />
            {activity.length ? (
              <ul className="timeline" style={{ paddingTop: 14 }}>
                {activity.slice(0, 6).map((a, i) => (
                  <li key={`${a.ts}-${i}`}>
                    {a.text}
                    <small>{new Date(a.ts).toLocaleString()}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="activity"
                title="No activity yet"
                desc="Your unlocks, lists and exports will show up here."
              />
            )}
          </section>
        </div>
      </div>
    </>
  );
}

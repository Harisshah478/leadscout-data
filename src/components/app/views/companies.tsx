"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Input, Select, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { INDUSTRIES, SIZES } from "@/lib/filters";
import { n } from "@/lib/format";
import { searchCompanies } from "@/lib/supabase/queries";
import type { Company } from "@/lib/types";

export function CompaniesView() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [ind, setInd] = useState("");
  const [size, setSize] = useState("");
  const [hiring, setHiring] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    rows: Company[];
    total: number;
    counts: Record<string, number>;
    capped: boolean;
    error: string | null;
  }>({ key: "", rows: [], total: 0, counts: {}, capped: false, error: null });

  const queryKey = `${q}|${ind}|${size}|${hiring}|${refresh}`;

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      const res = await searchCompanies({
        q,
        industry: ind || undefined,
        size: size || undefined,
        hiring,
      });
      if (!alive) return;
      setResult({
        key: queryKey,
        rows: res.rows,
        total: res.total,
        counts: res.counts,
        capped: res.capped,
        error: res.error,
      });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, ind, size, hiring, queryKey]);

  const loading = result.key !== queryKey;
  const rows = result.rows;
  const contactsByCompany = result.counts;

  const cols: Col<Company>[] = [
    {
      key: "name",
      label: "Company",
      render: (c) => (
        <div className="person">
          <Avatar name={c.name} square />
          <div>
            <b>{c.name}</b>
            <span className="mono">{c.domain}</span>
          </div>
        </div>
      ),
    },
    { key: "industry", label: "Industry", cls: "hide-sm", render: (c) => c.industry },
    { key: "size", label: "Employees", cls: "hide-sm", render: (c) => c.size },
    { key: "city", label: "HQ", render: (c) => [c.city, c.cc].filter(Boolean).join(", ") || "—" },
    { key: "revenue", label: "Revenue", cls: "hide-sm hide-md", render: (c) => c.revenue || "—" },
    {
      key: "signals",
      label: "Signals",
      sortable: false,
      cls: "hide-sm hide-md",
      render: (c) => (
        <>
          {c.hiring && <span className="badge badge--info">Hiring</span>}
          {c.hiring && c.funding && " "}
          {c.funding && <span className="badge badge--brand">{c.funding}</span>}
        </>
      ),
    },
    {
      key: "people",
      label: "Contacts",
      cls: "c-num",
      sortable: false,
      sortVal: (c) => contactsByCompany[c.id] ?? 0,
      render: (c) => <span className="num">{n(contactsByCompany[c.id] ?? 0)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Find companies"
        desc="Browse accounts, then see the decision makers inside each one."
      />
      <section className="card">
        <div className="row row--wrap" style={{ padding: 14, gap: 10 }}>
          <div className="input-wrap grow" style={{ minWidth: 200 }}>
            <Icon name="search" />
            <Input
              id="cq"
              placeholder="Company name or domain"
              aria-label="Search companies"
              data-primary-search
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select
            id="ci"
            className="select"
            style={{ width: "auto" }}
            aria-label="Industry"
            value={ind}
            onChange={(e) => setInd(e.target.value)}
          >
            <option value="">All industries</option>
            {INDUSTRIES.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </Select>
          <Select
            id="cs"
            className="select"
            style={{ width: "auto" }}
            aria-label="Company size"
            value={size}
            onChange={(e) => setSize(e.target.value)}
          >
            <option value="">Any size</option>
            {SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <Switch checked={hiring} onChange={setHiring} label="Hiring now" />
        </div>
        {result.capped && !loading && !result.error && (
          <p className="hint" style={{ padding: "0 14px 10px" }}>
            Showing the first {n(rows.length)} matches — refine your search to narrow the list.
          </p>
        )}
        <DataTable
          rows={rows}
          cols={cols}
          onRow={(id) => {
            const c = rows.find((x) => x.id === id);
            if (!c) return;
            router.push(`/app/search?q=${encodeURIComponent(c.name)}`);
          }}
          empty={
            loading ? (
              <EmptyState
                icon="building"
                title="Loading companies…"
                desc="Fetching accounts from the live dataset."
              />
            ) : result.error ? (
              <EmptyState
                icon="help"
                title="Couldn't load companies"
                desc={result.error}
                action={
                  <button
                    className="btn btn--secondary"
                    type="button"
                    onClick={() => setRefresh((v) => v + 1)}
                  >
                    Try again
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon="building"
                title="No companies match"
                desc="Try a different name, industry or size."
              />
            )
          }
        />
      </section>
    </>
  );
}

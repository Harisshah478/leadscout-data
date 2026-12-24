"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useToast } from "@/components/overlays/toast";
import { Avatar } from "@/components/ui/avatar";
import { Input, Select, Switch } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page";
import { DataTable, type Col } from "@/components/ui/table";
import { n } from "@/lib/format";
import { data } from "@/lib/sample-data";
import type { Company } from "@/lib/types";

const contactsByCompany = new Map<string, number>();
data.people.forEach((p) => {
  contactsByCompany.set(p.companyId, (contactsByCompany.get(p.companyId) ?? 0) + 1);
});

export function CompaniesView() {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [ind, setInd] = useState("");
  const [size, setSize] = useState("");
  const [hiring, setHiring] = useState(false);

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return data.companies.filter(
      (c) =>
        (!t || `${c.name}${c.domain}`.toLowerCase().includes(t)) &&
        (!ind || c.industry === ind) &&
        (!size || c.size === size) &&
        (!hiring || c.hiring),
    );
  }, [q, ind, size, hiring]);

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
    { key: "city", label: "HQ", render: (c) => `${c.city}, ${c.cc}` },
    { key: "revenue", label: "Revenue", cls: "hide-sm hide-md", render: (c) => c.revenue },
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
      sortVal: (c) => contactsByCompany.get(c.id) ?? 0,
      render: (c) => <span className="num">{n(contactsByCompany.get(c.id) ?? 0)}</span>,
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
            {data.industries.map((i) => (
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
            {data.sizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <Switch checked={hiring} onChange={setHiring} label="Hiring now" />
        </div>
        <DataTable
          rows={rows}
          cols={cols}
          onRow={(id) => {
            const c = data.companies.find((x) => x.id === id);
            if (!c) return;
            router.push(`/app/search?q=${encodeURIComponent(c.city)}`);
            toast(`Showing people near ${c.city}. Tip: add the company's industry filter.`);
          }}
        />
      </section>
    </>
  );
}

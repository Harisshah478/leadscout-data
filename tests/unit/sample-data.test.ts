import { describe, expect, it } from "vitest";
import { createData, data } from "@/lib/sample-data";

describe("sample data", () => {
  it("is deterministic across two independent loads", () => {
    const a = createData();
    const b = createData();
    expect(a.people).toEqual(b.people);
    expect(a.companies).toEqual(b.companies);
    expect(a.team).toEqual(b.team);
  });

  it("generates a dataset big enough to look real", () => {
    expect(data.people.length).toBeGreaterThanOrEqual(500);
    expect(data.companies.length).toBeGreaterThanOrEqual(100);
    expect(data.orgs.length).toBeGreaterThanOrEqual(40);
    expect(data.orders.length).toBeGreaterThanOrEqual(30);
    expect(data.team.length).toBe(5);
  });

  it("gives every person a verifiable identity and a company link", () => {
    const companyIds = new Set(data.companies.map((c) => c.id));
    for (const p of data.people) {
      expect(p.email).toContain("@");
      expect(companyIds.has(p.companyId)).toBe(true);
      expect(p.confidence).toBeGreaterThanOrEqual(78);
      expect(p.confidence).toBeLessThanOrEqual(99);
      expect(["verified", "likely"]).toContain(p.emailStatus);
    }
  });

  it("keeps admin plans within the proposed catalogue", () => {
    const allowed = new Set(["Free", "Pay as you go", "Starter", "Growth", "Business"]);
    for (const o of data.orgs) expect(allowed.has(o.plan)).toBe(true);
  });
});

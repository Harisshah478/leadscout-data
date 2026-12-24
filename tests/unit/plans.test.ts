import { describe, expect, it } from "vitest";
import { ANNUAL_OFF, PKR_PER_USD, getPlan, money, packs, plans } from "@/lib/plans";

describe("plans", () => {
  it("keeps the proposed pricing anchors", () => {
    expect(PKR_PER_USD).toBe(280);
    expect(ANNUAL_OFF).toBeGreaterThan(0);
    expect(ANNUAL_OFF).toBeLessThan(0.5);
  });

  it("has a free plan with 100 credits", () => {
    const free = getPlan("free");
    expect(free?.monthly).toBe(0);
    expect(free?.credits).toBe(100);
  });

  it("marks exactly one plan as popular and it is growth", () => {
    const popular = plans.filter((p) => p.popular);
    expect(popular).toHaveLength(1);
    expect(popular[0].id).toBe("growth");
  });

  it("prices credit packs so more money buys a lower per-credit cost", () => {
    const perCredit = packs.map((p) => p.rs / p.credits);
    for (let i = 1; i < perCredit.length; i++) {
      expect(perCredit[i]).toBeLessThanOrEqual(perCredit[i - 1]);
    }
    expect(perCredit[0]).toBeCloseTo(0.5, 10);
  });

  it("formats money in both currencies", () => {
    expect(money(14900)).toBe("Rs 14,900");
    expect(money(14900, "USD")).toBe("$53.21");
  });
});

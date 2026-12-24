import { describe, expect, it } from "vitest";
import { ago, color, date, initials, n, rs, usd } from "@/lib/format";

describe("format", () => {
  it("formats numbers with locale grouping", () => {
    expect(n(1234567)).toBe("1,234,567");
    expect(n(0)).toBe("0");
  });

  it("formats PKR", () => {
    expect(rs(14900)).toBe("Rs 14,900");
    expect(rs(-250)).toBe("Rs -250");
  });

  it("formats USD and never rounds a live unit price to $0.00", () => {
    expect(usd(14900 / 280)).toBe("$53.21");
    expect(usd(0.5 / 280)).toBe("$0.0018");
    expect(usd(150)).toBe("$150");
  });

  it("describes record age", () => {
    expect(ago(0)).toBe("today");
    expect(ago(1)).toBe("yesterday");
    expect(ago(5)).toBe("5 days ago");
    expect(ago(30)).toBe("1 month ago");
    expect(ago(90)).toBe("3 months ago");
  });

  it("formats dates in en-GB", () => {
    expect(date(new Date(2026, 11, 12).getTime())).toBe("12 Dec 2026");
  });

  it("derives stable avatar colours and initials", () => {
    expect(color("Ayesha Malik")).toBe(color("Ayesha Malik"));
    expect(color("Ayesha Malik")).toMatch(/^#[0-9a-f]{6}$/);
    expect(initials("Ayesha Malik")).toBe("AM");
    expect(initials("  bilal   ahmed ")).toBe("BA");
  });
});

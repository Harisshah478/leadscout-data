import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DemoSearch } from "@/components/site/demo-search";

function search(text: string) {
  const { container } = render(<DemoSearch />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
  return {
    count: container.querySelector("#demo-count")!.textContent,
    rows: container.querySelectorAll("tbody tr").length,
  };
}

describe("home page demo search", () => {
  it.each(["zzzzqqq", "zz", "plumbers in Tokyo"])("shows no contacts for %s", (text) => {
    const { count, rows } = search(text);
    expect(count).toBe("No matches in the sample data");
    expect(rows).toBe(0);
    expect(screen.queryByText("Unlock these contacts free")).toBeNull();
  });

  it.each([
    "Marketing managers in London",
    "CEOs in New York",
    "Sales directors in Manchester",
    "HR managers in London",
    "UK",
  ])("still finds contacts for %s", (text) => {
    const { count, rows } = search(text);
    expect(count).toContain("matching contacts");
    expect(rows).toBeGreaterThan(0);
  });

  it("shows the whole sample before a search", () => {
    expect(search("").count).toContain("720 matching contacts");
  });
});

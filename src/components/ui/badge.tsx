import type { ReactNode } from "react";

export type Tone = "ok" | "warn" | "bad" | "info" | "brand" | "neutral";

interface BadgeProps {
  tone?: Tone;
  /** Adds the leading status dot used across tables. */
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "neutral", dot = false, className = "", children }: BadgeProps) {
  return (
    <span
      className={["badge", tone !== "neutral" && `badge--${tone}`, dot && "badge--dot", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}

/** Exact port of `LS.statusBadge` — same status → tone mapping, same neutral entries. */
const STATUS_TONE: Record<string, Tone> = {
  Active: "ok",
  Paid: "ok",
  Healthy: "ok",
  Delivered: "ok",
  Done: "ok",
  Solved: "ok",
  Connected: "ok",
  verified: "ok",
  Verified: "ok",
  Pending: "warn",
  "Past due": "warn",
  Invited: "warn",
  Stale: "warn",
  "In progress": "warn",
  likely: "warn",
  Medium: "warn",
  Verifying: "info",
  Sourcing: "info",
  "QA review": "info",
  Open: "brand",
  New: "brand",
  Failed: "bad",
  Suspended: "bad",
  Locked: "bad",
  Degraded: "bad",
  Urgent: "bad",
  High: "bad",
};

export function StatusBadge({
  status,
  dot = true,
  className,
}: {
  status: string;
  dot?: boolean;
  className?: string;
}) {
  return (
    <Badge tone={STATUS_TONE[status] ?? "neutral"} dot={dot} className={className}>
      {status}
    </Badge>
  );
}

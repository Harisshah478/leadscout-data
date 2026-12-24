import type { ReactNode } from "react";
import type { IconName } from "./icon";
import { Icon } from "./icon";

export function Card({
  className = "",
  children,
  ...rest
}: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <section className={["card", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </section>
  );
}

export function CardHd({
  title,
  actions,
  icon,
  children,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  icon?: IconName;
  children?: ReactNode;
}) {
  return (
    <header className="card__hd">
      {icon && <Icon name={icon} />}
      {title && <h2 className="grow">{title}</h2>}
      {children}
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

export function CardBd({ children }: { children: ReactNode }) {
  return <div className="card__bd">{children}</div>;
}

export function CardFt({ children }: { children: ReactNode }) {
  return <footer className="card__ft">{children}</footer>;
}

interface KpiProps {
  label: string;
  value: ReactNode;
  foot?: ReactNode;
  icon?: IconName;
  /** Optional trend badge rendered in the footer row. */
  tone?: "ok" | "bad" | "neutral";
}

export function Kpi({ label, value, foot, icon }: KpiProps) {
  return (
    <div className="card kpi">
      <div className="kpi__label">
        {icon && <Icon name={icon} />}
        {label}
      </div>
      <div className="kpi__value">{value}</div>
      <div className="kpi__foot">{foot}</div>
    </div>
  );
}

/** Always four columns — the design system hard-codes the grid. */
export function Kpis({ children }: { children: ReactNode }) {
  return <div className="kpis">{children}</div>;
}

/** `LS.spark()` — 96×28 polyline used in KPI footers. */
export function Spark({ data, color = "var(--brand)" }: { data: number[]; color?: string }) {
  const W = 96;
  const H = 28;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const r = max - min || 1;
  const d = data
    .map(
      (v, i) =>
        `${i ? "L" : "M"}${((i * W) / (data.length - 1)).toFixed(1)} ${(
          H -
          2 -
          ((v - min) / r) * (H - 4)
        ).toFixed(1)}`,
    )
    .join(" ");
  return (
    <svg width="96" height="28" viewBox="0 0 96 28" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" />
    </svg>
  );
}

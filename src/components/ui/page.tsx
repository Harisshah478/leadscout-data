import type { ReactNode } from "react";
import type { IconName } from "./icon";
import { Icon } from "./icon";

/** `LS.head()` — the standard page title block. */
export function PageHeader({
  title,
  desc,
  actions,
}: {
  title: string;
  desc?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page__hd">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon = "inbox",
  title,
  desc,
  action,
}: {
  icon?: IconName;
  title: string;
  desc?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty__art">
        <Icon name={icon} size="lg" />
      </span>
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      {action}
    </div>
  );
}

/** `LS.delta()` — `▲ 12.3%` / `▼ 4.0%` with the good direction coloured. */
export function Delta({ value, goodUp = true }: { value: number; goodUp?: boolean }) {
  const up = value >= 0;
  const good = goodUp === false ? !up : up;
  return (
    <span className={good ? "delta delta--up" : "delta delta--down"}>
      {up ? "▲" : "▼"} {Math.abs(value).toFixed(1)}%
    </span>
  );
}

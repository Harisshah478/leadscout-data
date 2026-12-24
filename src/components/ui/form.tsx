"use client";

import { type ComponentProps, type ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export function Field({
  label,
  htmlFor,
  hint,
  hintId,
  error,
  children,
  className = "",
}: {
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  hintId?: string;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={["field", className].filter(Boolean).join(" ")}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && (
        <span className="hint" id={hintId}>
          {hint}
        </span>
      )}
      {error && (
        <span className="hint" style={{ color: "var(--bad)" }}>
          {error}
        </span>
      )}
    </div>
  );
}

interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  /** Leading icon — wraps the field in `.input-wrap`. */
  icon?: IconName;
  /** Trailing keyboard hint rendered inside `.input-wrap`. */
  kbd?: string;
}

export function Input({ icon, kbd, className = "", ...rest }: InputProps) {
  const input = <input className={["input", className].filter(Boolean).join(" ")} {...rest} />;
  if (!icon && !kbd) return input;
  return (
    <span className="input-wrap">
      {icon && <Icon name={icon} />}
      {input}
      {kbd && <span className="kbd">{kbd}</span>}
    </span>
  );
}

export function Select({ className = "", ...rest }: ComponentProps<"select">) {
  return <select className={["select", className].filter(Boolean).join(" ")} {...rest} />;
}

export function Textarea({ className = "", ...rest }: ComponentProps<"textarea">) {
  return <textarea className={["textarea", className].filter(Boolean).join(" ")} {...rest} />;
}

/** `LS` switch markup: `<label class="switch"><input><i></i><span/></label>`. */
export function Switch({
  checked,
  onChange,
  label,
  srLabel,
  ...rest
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: ReactNode;
  srLabel?: string;
} & Omit<ComponentProps<"input">, "checked" | "onChange" | "type">) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        {...rest}
      />
      <i />
      {label ? <span>{label}</span> : <span className="sr-only">{srLabel}</span>}
    </label>
  );
}

export function Check({
  label,
  ...rest
}: { label: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="check">
      <input type="checkbox" {...rest} />
      {label}
    </label>
  );
}

export function Progress({
  value,
  tone,
  width,
  title,
  style,
  className = "",
}: {
  value: number;
  tone?: "ok" | "warn";
  width?: number | string;
  title?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={["progress", tone && `progress--${tone}`, className].filter(Boolean).join(" ")}
      style={style ?? (width ? { width } : undefined)}
      title={title}
    >
      <i style={{ width: value + "%" }} />
    </div>
  );
}

/** `<div class="callout callout--x"><Icon/><span>…</span></div>` */
export function Callout({
  tone = "neutral",
  icon,
  children,
  className = "",
  ...rest
}: {
  tone?: "info" | "warn" | "ok" | "neutral";
  icon?: IconName;
  children: ReactNode;
} & Omit<ComponentProps<"div">, "children">) {
  return (
    <div
      className={["callout", tone !== "neutral" && `callout--${tone}`, className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function Chips({
  values,
  onRemove,
  onAdd,
  addPlaceholder,
  addLabel,
}: {
  values: string[];
  onRemove?: (value: string) => void;
  /** When given, a suggest input is rendered above the chip list (the filter-panel pattern). */
  onAdd?: (value: string) => void;
  addPlaceholder?: string;
  addLabel?: string;
}) {
  return (
    <>
      {onAdd && (
        <div className="input-wrap" style={{ marginBottom: values.length ? 8 : 0 }}>
          <input
            className="input input--sm"
            aria-label={addLabel}
            placeholder={addPlaceholder}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              const v = e.currentTarget.value.trim();
              if (v) {
                onAdd(v);
                e.currentTarget.value = "";
              }
            }}
          />
        </div>
      )}
      <div className="chips">
        {values.map((v) => (
          <span key={v} className="chip">
            {v}
            {onRemove && (
              <button type="button" aria-label={`Remove ${v}`} onClick={() => onRemove(v)}>
                <Icon name="x" size="sm" />
              </button>
            )}
          </span>
        ))}
      </div>
    </>
  );
}

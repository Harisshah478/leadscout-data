import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark" | "danger";
export type ButtonSize = "sm" | "lg";

type Chrome = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  /** Square icon-only button (`.btn--icon`). */
  iconBtn?: boolean;
  className?: string;
};

function classes({ variant, size, block, iconBtn, className = "" }: Chrome): string {
  return [
    "btn",
    variant && `btn--${variant}`,
    size && `btn--${size}`,
    block && "btn--block",
    iconBtn && "btn--icon",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

function content(icon: IconName | undefined, iconEnd: IconName | undefined, children: ReactNode) {
  return (
    <>
      {icon && <Icon name={icon} />}
      {children}
      {iconEnd && <Icon name={iconEnd} />}
    </>
  );
}

interface ButtonProps extends Chrome, Omit<ComponentProps<"button">, "className" | "children"> {
  icon?: IconName;
  iconEnd?: IconName;
  children?: ReactNode;
}

export function Button({
  variant,
  size,
  block,
  iconBtn,
  icon,
  iconEnd,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={classes({ variant, size, block, iconBtn, className })} {...rest}>
      {content(icon, iconEnd, children)}
    </button>
  );
}

interface ButtonLinkProps
  extends Chrome, Omit<ComponentProps<typeof Link>, "className" | "children"> {
  icon?: IconName;
  iconEnd?: IconName;
  children?: ReactNode;
}

/** Client navigation that keeps the exact same button chrome. */
export function ButtonLink({
  variant,
  size,
  block,
  iconBtn,
  icon,
  iconEnd,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={classes({ variant, size, block, iconBtn, className })} {...rest}>
      {content(icon, iconEnd, children)}
    </Link>
  );
}

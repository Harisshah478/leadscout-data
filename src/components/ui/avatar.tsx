import { color, initials } from "@/lib/format";

interface AvatarProps {
  name: string;
  square?: boolean;
  large?: boolean;
  className?: string;
}

/** `LS.av()` — stable brand colour + initials. */
export function Avatar({ name, square, large, className = "" }: AvatarProps) {
  return (
    <span
      className={["avatar", square && "avatar--sq", large && "avatar--lg", className]
        .filter(Boolean)
        .join(" ")}
      style={{ background: color(name) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

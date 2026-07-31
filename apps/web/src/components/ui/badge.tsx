import type { ReactNode } from "react";

export type BadgeVariant =
  | "default"
  | "brand"
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "muted";

const variants: Record<BadgeVariant, string> = {
  default: "border-zinc-600 bg-zinc-800/60 text-zinc-300",
  brand: "border-brand/50 bg-brand/10 text-brand",
  critical: "border-critical/50 bg-critical/10 text-critical",
  high: "border-high/50 bg-high/10 text-high",
  medium: "border-medium/50 bg-medium/10 text-medium",
  low: "border-low/50 bg-low/10 text-low",
  muted: "border-zinc-700 bg-transparent text-zinc-500",
};

// 상태/심각도 표시용 배지. 모노스페이스 + 대문자로 터미널 느낌을 낸다.
export function Badge({
  variant = "default",
  className = "",
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

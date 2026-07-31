import type { ReactNode } from "react";

// 다크 패널 카드. hover 시 미세한 볼더 발광 옵션(interactive)을 제공한다.
export function Card({
  className = "",
  interactive = false,
  children,
}: {
  className?: string;
  interactive?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-lg border border-line bg-panel ${
        interactive ? "transition-colors hover:border-brand/40" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  action,
  className = "",
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between border-b border-line px-5 py-3 ${className}`}>
      <h2 className="font-mono text-sm font-semibold tracking-wide text-zinc-300">{title}</h2>
      {action}
    </div>
  );
}

export function CardBody({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}

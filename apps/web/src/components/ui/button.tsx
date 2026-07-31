import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "ghost" | "danger";

// variant별 클래스 조합을 반환한다. Link에도 같은 스타일을 입히기 위해 별도 함수로 노출한다.
export function buttonVariants({ variant = "primary" }: { variant?: Variant } = {}): string {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 font-mono text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40";
  const variants: Record<Variant, string> = {
    primary:
      "bg-brand text-zinc-950 hover:bg-brand-strong hover:shadow-[0_0_20px_rgb(34_255_136/0.35)]",
    outline:
      "border border-zinc-700 bg-transparent text-zinc-200 hover:border-brand/60 hover:text-brand",
    ghost: "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100",
    danger:
      "border border-critical/50 bg-critical/10 text-critical hover:bg-critical/20",
  };
  return `${base} ${variants[variant]}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button className={`${buttonVariants({ variant })} ${className}`} {...props} />;
}

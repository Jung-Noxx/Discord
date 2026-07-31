import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { LocaleSwitcher } from "./locale-switcher";

// 공통 헤더: 터미널 프롬프트 로고, 로케일 전환, 로그인 링크.
export function SiteHeader() {
  const t = useTranslations("common");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-mono text-lg font-bold tracking-tight text-zinc-100">
          <span className="text-brand glow-text">&gt;_</span> {t("appName")}
          <span className="ml-2 hidden text-xs font-normal text-zinc-500 sm:inline">
            by {t("teamName")}
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <LocaleSwitcher />
          <Link
            href="/login"
            className="rounded-md border border-zinc-700 px-4 py-1.5 font-mono text-sm font-medium text-zinc-300 transition-colors hover:border-brand/60 hover:text-brand"
          >
            {t("login")}
          </Link>
        </div>
      </div>
    </header>
  );
}

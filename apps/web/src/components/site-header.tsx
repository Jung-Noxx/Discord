import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { LocaleSwitcher } from "./locale-switcher";

// 공통 헤더: 로고, 로케일 전환, 로그인 링크.
export function SiteHeader() {
  const t = useTranslations("common");

  return (
    <header className="border-b border-slate-200">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {t("appName")}
        </Link>
        <div className="flex items-center gap-4">
          <LocaleSwitcher />
          <Link
            href="/login"
            className="rounded-md border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            {t("login")}
          </Link>
        </div>
      </div>
    </header>
  );
}

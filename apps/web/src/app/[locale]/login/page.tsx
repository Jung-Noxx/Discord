import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { SiteHeader } from "@/components/site-header";

// 로그인 페이지: Discord OAuth 진입점.
// 실제 OAuth 핸드셰이크는 API(apps/api)가 담당한다 (Phase 2 연동 예정).
export default function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("login");
  const common = useTranslations("common");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  return (
    <>
      <SiteHeader />
      <main className="relative flex min-h-[calc(100vh-65px)] items-center justify-center overflow-hidden px-6">
        <div className="terminal-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="glow-box relative w-full max-w-md rounded-lg border border-line bg-panel p-8 text-center">
          <p className="font-mono text-sm text-brand">
            <span className="animate-blink">▊</span> auth.required
          </p>
          <h1 className="mt-4 text-2xl font-bold text-zinc-50">{t("title")}</h1>
          <p className="mt-3 text-sm text-zinc-400">{t("subtitle")}</p>

          {/* 외부 OAuth URL이므로 로케일 라우팅 Link가 아닌 일반 앵커 사용 */}
          <a
            href={`${apiUrl}/api/v1/auth/discord`}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#5865F2] px-4 py-3 font-mono text-sm font-semibold text-white transition-all hover:bg-[#4752c4] hover:shadow-[0_0_24px_rgb(88_101_242/0.4)]"
          >
            {common("loginWithDiscord")}
          </a>

          <p className="mt-6 text-xs leading-relaxed text-zinc-500">{t("note")}</p>
          <Link
            href="/"
            className="mt-6 inline-block font-mono text-xs text-zinc-500 transition-colors hover:text-brand"
          >
            {t("back")}
          </Link>
        </div>
      </main>
    </>
  );
}

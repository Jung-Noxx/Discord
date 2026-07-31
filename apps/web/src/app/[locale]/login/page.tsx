import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { SiteHeader } from "@/components/site-header";

// 로그인 페이지 셸: 백엔드 OAuth 엔드포인트(/api/v1/auth/discord)로 이동하는 버튼만 둔다.
// API 서버 주소는 환경변수 NEXT_PUBLIC_API_URL로 주입한다 (미설정 시 로컬 기본값).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("common");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-sm flex-col items-center px-6 py-24">
        <h1 className="text-2xl font-bold">{t("login")}</h1>
        {/* OAuth 시작은 백엔드에서 처리하므로 외부 링크(a 태그)로 이동한다. */}
        <a
          href={`${API_URL}/api/v1/auth/discord`}
          className="mt-8 w-full rounded-md bg-[#5865F2] px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#4752C4]"
        >
          {t("loginWithDiscord")}
        </a>
      </main>
    </>
  );
}

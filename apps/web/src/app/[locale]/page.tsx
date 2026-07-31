import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { SiteHeader } from "@/components/site-header";

// 랜딩 페이지: NullOps 제품 소개와 로그인 진입점.
export default function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("landing");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-6 text-lg text-slate-600">{t("subtitle")}</p>
        <Link
          href="/login"
          className="mt-10 rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          {t("cta")}
        </Link>
      </main>
    </>
  );
}

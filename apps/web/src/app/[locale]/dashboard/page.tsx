import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { SiteHeader } from "@/components/site-header";

// 대시보드 셸: 서버 목록, 상태, 위험 요소, 최근 변경 사항의 자리 표시 레이아웃.
// 실제 데이터 연동은 이후 Phase에서 진행한다.
export default function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("dashboard");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-bold">{t("title")}</h1>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {/* 서버 목록 */}
          <section className="rounded-lg border border-slate-200 p-6 md:col-span-2">
            <h2 className="text-lg font-semibold">{t("servers")}</h2>
            <p className="mt-4 text-sm text-slate-500">{t("empty")}</p>
          </section>

          {/* 서버 상태 요약 */}
          <section className="rounded-lg border border-slate-200 p-6">
            <h2 className="text-lg font-semibold">{t("health")}</h2>
            <div className="mt-4 h-24 rounded-md bg-slate-50" />
          </section>

          {/* 위험 요소 요약 */}
          <section className="rounded-lg border border-slate-200 p-6">
            <h2 className="text-lg font-semibold">{t("risks")}</h2>
            <div className="mt-4 h-24 rounded-md bg-slate-50" />
          </section>

          {/* 최근 변경 사항 */}
          <section className="rounded-lg border border-slate-200 p-6 md:col-span-2">
            <h2 className="text-lg font-semibold">{t("recentChanges")}</h2>
            <div className="mt-4 h-32 rounded-md bg-slate-50" />
          </section>
        </div>
      </main>
    </>
  );
}

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { mockServers, totalOpenRisks, type CollectionStatus } from "@/lib/mock/servers";
import { getMockTimeline } from "@/lib/mock/timeline";
import { formatDateTime, pick } from "@/lib/mock/types";

// 대시보드 통합 홈: 전체 서버 Health, 위험 요약, 최근 변경, 수집 상태.
export default function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("dashboard");
  const common = useTranslations("common");

  const avgHealth = Math.round(
    mockServers.reduce((sum, s) => sum + s.healthScore, 0) / mockServers.length,
  );
  const openRisks = mockServers.reduce((sum, s) => sum + totalOpenRisks(s), 0);
  const recent = getMockTimeline(mockServers[0]!.id).slice(0, 4);

  const statusBadge: Record<CollectionStatus, { variant: "brand" | "medium" | "critical"; label: string }> = {
    active: { variant: "brand", label: t("statusActive") },
    paused: { variant: "medium", label: t("statusPaused") },
    error: { variant: "critical", label: t("statusError") },
  };

  return (
    <div className="space-y-8">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      {/* 요약 스탯 */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t("statServers"), value: String(mockServers.length) },
          { label: t("statAvgHealth"), value: String(avgHealth) },
          { label: t("statOpenRisks"), value: String(openRisks), accent: openRisks > 0 },
          { label: t("statEvents"), value: "128" },
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <p className="font-mono text-xs tracking-widest text-zinc-500 uppercase">{stat.label}</p>
            <p
              className={`mt-2 font-mono text-3xl font-bold ${
                stat.accent ? "text-critical" : "text-zinc-50"
              }`}
            >
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* 서버 Health 테이블 */}
        <Card>
          <CardHeader
            title={t("healthTitle")}
            action={
              <Link href="/dashboard/servers" className="font-mono text-xs text-brand hover:underline">
                {common("viewAll")}
              </Link>
            }
          />
          <CardBody className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line font-mono text-[11px] tracking-widest text-zinc-600 uppercase">
                  <th className="px-5 py-2 text-left font-medium">{t("colServer")}</th>
                  <th className="px-5 py-2 text-left font-medium">{t("colHealth")}</th>
                  <th className="px-5 py-2 text-left font-medium">{t("colRisks")}</th>
                  <th className="px-5 py-2 text-left font-medium">{t("colStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {mockServers.map((server) => (
                  <tr key={server.id} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-3">
                      <Link
                        href={`/dashboard/servers/${server.id}`}
                        className="text-zinc-100 transition-colors hover:text-brand"
                      >
                        {server.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 font-mono">
                      <span
                        className={
                          server.healthScore >= 80
                            ? "text-brand"
                            : server.healthScore >= 60
                              ? "text-medium"
                              : "text-critical"
                        }
                      >
                        {server.healthScore}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-zinc-400">{totalOpenRisks(server)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={statusBadge[server.collectionStatus].variant}>
                        {statusBadge[server.collectionStatus].label}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>

        {/* 최근 변경 */}
        <Card>
          <CardHeader
            title={t("recentTitle")}
            action={
              <Link
                href={`/dashboard/servers/${mockServers[0]!.id}/timeline`}
                className="font-mono text-xs text-brand hover:underline"
              >
                {common("viewAll")}
              </Link>
            }
          />
          <CardBody className="space-y-4">
            {recent.map((event) => (
              <div key={event.id} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-200">{pick(event.summary, locale)}</p>
                  <p className="mt-0.5 font-mono text-xs text-zinc-500">
                    {event.actor} → {event.target}
                  </p>
                </div>
                <time className="shrink-0 font-mono text-xs text-zinc-600">
                  {formatDateTime(event.at, locale)}
                </time>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <p className="font-mono text-xs text-zinc-600">{common("mockNotice")}</p>
    </div>
  );
}

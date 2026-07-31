import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { getMockServer, totalOpenRisks } from "@/lib/mock/servers";
import { getMockRisks } from "@/lib/mock/risks";
import { getMockTimeline } from "@/lib/mock/timeline";
import { formatDateTime, pick } from "@/lib/mock/types";

// 서버 개요: 규모 지표, Health Score, 미해결 위험, 최근 변경 미리보기.
export default function ServerOverviewPage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("server");
  const common = useTranslations("common");
  const server = getMockServer(guildId);
  const risks = getMockRisks(guildId).filter((r) => r.status === "open").slice(0, 3);
  const recent = getMockTimeline(guildId).slice(0, 5);

  const healthState =
    server.healthScore >= 80
      ? { label: t("healthGood"), color: "text-brand", ring: "border-brand/60" }
      : server.healthScore >= 60
        ? { label: t("healthWarn"), color: "text-medium", ring: "border-medium/60" }
        : { label: t("healthBad"), color: "text-critical", ring: "border-critical/60" };

  return (
    <div className="space-y-6">
      <SectionTitle title={t("overviewTitle")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t("members"), value: server.memberCount.toLocaleString() },
          { label: t("channels"), value: String(server.channelCount) },
          { label: t("roles"), value: String(server.roleCount) },
          { label: t("openRisks"), value: String(totalOpenRisks(server)) },
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <p className="font-mono text-xs tracking-widest text-zinc-500 uppercase">{stat.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-zinc-50">{stat.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Health Score 게이지 */}
        <Card className="flex flex-col items-center justify-center p-8">
          <p className="font-mono text-xs tracking-widest text-zinc-500 uppercase">
            {t("healthScore")}
          </p>
          <div
            className={`mt-4 flex h-32 w-32 items-center justify-center rounded-full border-4 ${healthState.ring} glow-box`}
          >
            <span className={`font-mono text-4xl font-bold ${healthState.color}`}>
              {server.healthScore}
            </span>
          </div>
          <Badge
            variant={
              server.healthScore >= 80 ? "brand" : server.healthScore >= 60 ? "medium" : "critical"
            }
            className="mt-4"
          >
            {healthState.label}
          </Badge>
        </Card>

        {/* 미해결 위험 미리보기 */}
        <Card>
          <CardHeader
            title={t("openRisks")}
            action={
              <Link
                href={`/dashboard/servers/${guildId}/risks`}
                className="font-mono text-xs text-brand hover:underline"
              >
                {common("viewAll")}
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {risks.map((risk) => (
              <div key={risk.id} className="flex items-start gap-2">
                <Badge
                  variant={
                    risk.severity === "critical"
                      ? "critical"
                      : risk.severity === "high"
                        ? "high"
                        : risk.severity === "medium"
                          ? "medium"
                          : "low"
                  }
                >
                  {risk.severity}
                </Badge>
                <p className="text-sm text-zinc-300">{pick(risk.title, locale)}</p>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* 최근 변경 미리보기 */}
        <Card>
          <CardHeader
            title={t("recentChanges")}
            action={
              <Link
                href={`/dashboard/servers/${guildId}/timeline`}
                className="font-mono text-xs text-brand hover:underline"
              >
                {common("viewAll")}
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {recent.map((event) => (
              <div key={event.id}>
                <p className="text-sm text-zinc-300">{pick(event.summary, locale)}</p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-600">
                  {event.actor} · {formatDateTime(event.at, locale)}
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

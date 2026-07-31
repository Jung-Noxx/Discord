import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { getMockRisks, type RiskSeverity, type RiskStatus } from "@/lib/mock/risks";
import { formatDateTime, pick } from "@/lib/mock/types";

// 위험 센터: Finding 심각도/상태 관리.
export default function RisksPage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("risks");
  const findings = getMockRisks(guildId);
  const openCount = findings.filter((f) => f.status === "open").length;

  const severityVariant: Record<RiskSeverity, BadgeVariant> = {
    critical: "critical",
    high: "high",
    medium: "medium",
    low: "low",
  };
  const severityLabel: Record<RiskSeverity, string> = {
    critical: t("severityCritical"),
    high: t("severityHigh"),
    medium: t("severityMedium"),
    low: t("severityLow"),
  };
  const statusLabel: Record<RiskStatus, string> = {
    open: t("statusOpen"),
    in_progress: t("statusInProgress"),
    resolved: t("statusResolved"),
    dismissed: t("statusDismissed"),
  };
  const statusVariant: Record<RiskStatus, BadgeVariant> = {
    open: "critical",
    in_progress: "medium",
    resolved: "brand",
    dismissed: "muted",
  };

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      <p className="font-mono text-sm text-critical">{t("openCount", { count: openCount })}</p>

      <div className="space-y-3">
        {findings.map((finding) => (
          <Card key={finding.id} interactive className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={severityVariant[finding.severity]}>
                {severityLabel[finding.severity]}
              </Badge>
              <Badge variant={statusVariant[finding.status]}>{statusLabel[finding.status]}</Badge>
              <span className="font-mono text-xs text-zinc-600">{finding.id}</span>
            </div>
            <h2 className="mt-3 font-semibold text-zinc-100">{pick(finding.title, locale)}</h2>
            <p className="mt-1 text-sm text-zinc-400">{pick(finding.description, locale)}</p>
            <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-zinc-500">
              <span>
                {t("target")}: <span className="text-zinc-300">{finding.target}</span>
              </span>
              <span>
                {t("detectedAt")}:{" "}
                <span className="text-zinc-300">{formatDateTime(finding.detectedAt, locale)}</span>
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

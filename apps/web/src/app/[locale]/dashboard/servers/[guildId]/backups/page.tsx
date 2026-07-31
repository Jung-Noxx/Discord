import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { getMockBackups, type SnapshotStatus, type SnapshotTrigger } from "@/lib/mock/backups";
import { formatDateTime } from "@/lib/mock/types";

// 백업 센터: 스냅샷 목록, 생성, 비교/다운로드/복구 액션.
export default function BackupsPage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("backups");
  const snapshots = getMockBackups(guildId);

  const triggerLabel: Record<SnapshotTrigger, string> = {
    manual: t("triggerManual"),
    scheduled: t("triggerScheduled"),
  };
  const statusLabel: Record<SnapshotStatus, string> = {
    completed: t("statusCompleted"),
    running: t("statusRunning"),
    failed: t("statusFailed"),
  };
  const statusVariant: Record<SnapshotStatus, BadgeVariant> = {
    completed: "brand",
    running: "medium",
    failed: "critical",
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title={t("title")}
        description={t("subtitle")}
        action={<Button type="button">{t("create")}</Button>}
      />

      <Card>
        <CardHeader title={t("colId")} />
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line font-mono text-[11px] tracking-widest text-zinc-600 uppercase">
                <th className="px-5 py-2 text-left font-medium">{t("colId")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colCreatedAt")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colTrigger")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colContents")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colSize")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colStatus")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colActions")}</th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((snapshot) => (
                <tr key={snapshot.id} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3 font-mono text-zinc-200">{snapshot.id}</td>
                  <td className="px-5 py-3 font-mono text-zinc-400">
                    {formatDateTime(snapshot.createdAt, locale)}
                  </td>
                  <td className="px-5 py-3 text-zinc-300">{triggerLabel[snapshot.trigger]}</td>
                  <td className="px-5 py-3 text-zinc-300">
                    {snapshot.status === "completed"
                      ? t("contentsSummary", {
                          channels: snapshot.channelCount,
                          roles: snapshot.roleCount,
                        })
                      : "—"}
                  </td>
                  <td className="px-5 py-3 font-mono text-zinc-400">
                    {snapshot.status === "completed" ? `${snapshot.sizeMb} MB` : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={statusVariant[snapshot.status]}>
                      {statusLabel[snapshot.status]}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    {snapshot.status === "completed" ? (
                      <div className="flex gap-3 font-mono text-xs">
                        <button type="button" className="text-zinc-400 transition-colors hover:text-brand">
                          {t("compare")}
                        </button>
                        <button type="button" className="text-zinc-400 transition-colors hover:text-brand">
                          {t("download")}
                        </button>
                        <Link
                          href={`/dashboard/servers/${guildId}/restore`}
                          className="text-brand hover:underline"
                        >
                          {t("restore")}
                        </Link>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <p className="font-mono text-xs text-zinc-600">{t("note")}</p>
    </div>
  );
}

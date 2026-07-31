import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { getMockTimeline, type TimelineEventType } from "@/lib/mock/timeline";
import { formatDateTime, pick } from "@/lib/mock/types";

// 변경 타임라인: 필터 바(UI만) + 이벤트 목록 + before/after diff.
export default function TimelinePage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("timeline");
  const events = getMockTimeline(guildId);

  const typeLabel: Record<TimelineEventType, string> = {
    role_update: t("typeRoleUpdate"),
    channel_create: t("typeChannelCreate"),
    channel_delete: t("typeChannelDelete"),
    permission_change: t("typePermissionChange"),
    member_join: t("typeMemberJoin"),
    backup_create: t("typeBackupCreate"),
  };

  // 필터는 UI 골격만 — 실제 필터링은 API 연동 시 구현한다.
  const selectClass =
    "rounded-md border border-zinc-700 bg-panel px-3 py-1.5 font-mono text-sm text-zinc-300";

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      {/* 필터 바 (UI 골격) */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="filter-period">{t("filterPeriod")}</label>
        <select id="filter-period" className={selectClass} defaultValue="7d">
          <option value="24h">{t("period24h")}</option>
          <option value="7d">{t("period7d")}</option>
          <option value="30d">{t("period30d")}</option>
          <option value="all">{t("periodAll")}</option>
        </select>
        <label className="sr-only" htmlFor="filter-actor">{t("filterActor")}</label>
        <select id="filter-actor" className={selectClass} defaultValue="all">
          <option value="all">{t("allActors")}</option>
        </select>
        <label className="sr-only" htmlFor="filter-type">{t("filterType")}</label>
        <select id="filter-type" className={selectClass} defaultValue="all">
          <option value="all">{t("allTypes")}</option>
        </select>
      </div>

      <div className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-line">
        {events.map((event) => (
          <div key={event.id} className="relative pl-8">
            <span
              className="absolute top-2 left-0 h-[15px] w-[15px] rounded-full border-2 border-brand bg-void"
              aria-hidden
            />
            <Card>
              <CardBody>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">{typeLabel[event.type]}</Badge>
                    <span className="font-mono text-xs text-zinc-600">{event.id}</span>
                  </div>
                  <time className="font-mono text-xs text-zinc-500">
                    {formatDateTime(event.at, locale)}
                  </time>
                </div>
                <p className="mt-2 text-sm text-zinc-200">{pick(event.summary, locale)}</p>
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  {event.actor} → {event.target}
                </p>

                {event.diff ? (
                  <div className="mt-3 overflow-hidden rounded-md border border-line">
                    <table className="w-full font-mono text-xs">
                      <thead>
                        <tr className="border-b border-line bg-zinc-900/60 text-zinc-500">
                          <th className="px-3 py-1.5 text-left font-medium">field</th>
                          <th className="px-3 py-1.5 text-left font-medium">{t("diffBefore")}</th>
                          <th className="px-3 py-1.5 text-left font-medium">{t("diffAfter")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {event.diff.map((d) => (
                          <tr key={d.field} className="border-b border-line/60 last:border-0">
                            <td className="px-3 py-1.5 text-zinc-400">{d.field}</td>
                            <td className="px-3 py-1.5 text-critical/80">{d.before}</td>
                            <td className="px-3 py-1.5 text-brand">{d.after}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </CardBody>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

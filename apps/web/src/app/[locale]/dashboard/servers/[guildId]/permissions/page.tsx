import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { mockChannels, mockRoles, type OverrideState } from "@/lib/mock/permissions";

// 권한 맵: 역할 계층 + 채널 접근 매트릭스 (채널 보기 권한 기준).
export default function PermissionsPage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("permissions");

  const stateStyle: Record<OverrideState, { mark: string; className: string }> = {
    allow: { mark: "✓", className: "text-brand" },
    deny: { mark: "✕", className: "text-critical" },
    inherit: { mark: "—", className: "text-zinc-600" },
  };

  const sortedRoles = [...mockRoles].sort((a, b) => b.position - a.position);

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* 역할 계층 */}
        <Card>
          <CardHeader title={t("roleHierarchy")} />
          <CardBody className="space-y-2">
            {sortedRoles.map((role) => (
              <div
                key={role.id}
                className="flex items-center justify-between rounded-md border border-line/60 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: role.color }}
                    aria-hidden
                  />
                  <span className="text-sm text-zinc-200">{role.name}</span>
                  {role.isManaged ? <Badge variant="muted">{t("managed")}</Badge> : null}
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {role.memberCount.toLocaleString()}
                  {t("membersUnit")}
                </span>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* 채널 접근 매트릭스 */}
        <Card className="xl:col-span-2">
          <CardHeader title={t("channelMatrix")} action={<Badge variant="muted">{t("viewPermission")}</Badge>} />
          <CardBody className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line font-mono text-[11px] tracking-widest text-zinc-600 uppercase">
                  <th className="px-5 py-2 text-left font-medium">#</th>
                  {sortedRoles.map((role) => (
                    <th key={role.id} className="px-3 py-2 text-center font-medium">
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mockChannels.map((channel) => (
                  <tr key={channel.id} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-2.5 font-mono text-zinc-300">
                      {channel.type === "voice" ? "🔊" : "#"}
                      {channel.name}
                    </td>
                    {sortedRoles.map((role) => {
                      const state = channel.access[role.id] ?? "inherit";
                      const style = stateStyle[state];
                      return (
                        <td key={role.id} className={`px-3 py-2.5 text-center font-mono ${style.className}`}>
                          {style.mark}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      </div>

      {/* 범례 */}
      <Card className="p-4">
        <p className="font-mono text-xs tracking-widest text-zinc-600 uppercase">{t("legend")}</p>
        <div className="mt-2 flex flex-wrap gap-5 font-mono text-sm">
          <span className="text-brand">✓ {t("allow")}</span>
          <span className="text-critical">✕ {t("deny")}</span>
          <span className="text-zinc-500">— {t("inherit")}</span>
        </div>
      </Card>
    </div>
  );
}

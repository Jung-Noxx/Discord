import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { mockTeamMembers, type TeamRole } from "@/lib/mock/team";
import { formatDateTime } from "@/lib/mock/types";

// 팀·권한: 조직 멤버 목록과 역할(RBAC).
export default function TeamSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("settings.team");

  const roleLabel: Record<TeamRole, string> = {
    owner: t("roleOwner"),
    admin: t("roleAdmin"),
    operator: t("roleOperator"),
    viewer: t("roleViewer"),
  };
  const roleDesc: Record<TeamRole, string> = {
    owner: t("roleDescOwner"),
    admin: t("roleDescAdmin"),
    operator: t("roleDescOperator"),
    viewer: t("roleDescViewer"),
  };
  const roleVariant: Record<TeamRole, BadgeVariant> = {
    owner: "brand",
    admin: "low",
    operator: "medium",
    viewer: "muted",
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title={t("title")}
        description={t("subtitle")}
        action={<Button type="button">{t("invite")}</Button>}
      />

      <Card>
        <CardHeader title={t("colMember")} />
        <CardBody className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line font-mono text-[11px] tracking-widest text-zinc-600 uppercase">
                <th className="px-5 py-2 text-left font-medium">{t("colMember")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colRole")}</th>
                <th className="px-5 py-2 text-left font-medium">{t("colJoined")}</th>
              </tr>
            </thead>
            <tbody>
              {mockTeamMembers.map((member) => (
                <tr key={member.id} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3">
                    <p className="text-zinc-100">{member.name}</p>
                    <p className="font-mono text-xs text-zinc-500">{member.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={roleVariant[member.role]}>{roleLabel[member.role]}</Badge>
                    <p className="mt-1 text-xs text-zinc-500">{roleDesc[member.role]}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-zinc-400">
                    {formatDateTime(member.joinedAt, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

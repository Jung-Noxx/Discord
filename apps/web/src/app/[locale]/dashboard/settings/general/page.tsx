import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";

// 운영 설정: 알림, API 토큰, 데이터 삭제(위험 구역).
export default function GeneralSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("settings.general");

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      {/* 알림 */}
      <Card>
        <CardBody>
          <h2 className="font-mono text-sm font-semibold text-zinc-100">{t("notificationsTitle")}</h2>
          <p className="mt-1 text-sm text-zinc-400">{t("notificationsDesc")}</p>
          <div className="mt-4 space-y-3">
            {(["notificationsEmail", "notificationsWebhook"] as const).map((key) => (
              <label key={key} className="flex items-center gap-3 text-sm text-zinc-300">
                <input type="checkbox" defaultChecked={key === "notificationsEmail"} className="accent-[#22ff88]" />
                {t(key)}
              </label>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* API 토큰 */}
      <Card>
        <CardBody>
          <h2 className="font-mono text-sm font-semibold text-zinc-100">{t("apiTitle")}</h2>
          <p className="mt-1 text-sm text-zinc-400">{t("apiDesc")}</p>
          <div className="mt-4 flex items-center gap-4">
            <Button type="button" variant="outline">
              {t("apiIssue")}
            </Button>
            <p className="font-mono text-xs text-zinc-500">{t("apiNote")}</p>
          </div>
        </CardBody>
      </Card>

      {/* 데이터 삭제 (위험 구역) */}
      <Card className="border-critical/40">
        <CardBody>
          <h2 className="font-mono text-sm font-semibold text-critical">{t("dangerTitle")}</h2>
          <p className="mt-1 text-sm text-zinc-400">{t("dangerDesc")}</p>
          <Button type="button" variant="danger" className="mt-4">
            {t("dangerButton")}
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}

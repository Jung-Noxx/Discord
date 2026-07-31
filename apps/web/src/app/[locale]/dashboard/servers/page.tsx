import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { mockServers, totalOpenRisks } from "@/lib/mock/servers";

// 서버 목록 + 새 서버 연결 카드.
export default function ServersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("servers");
  const common = useTranslations("common");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  return (
    <div className="space-y-8">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {mockServers.map((server) => (
          <Card key={server.id} interactive className="flex flex-col p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-zinc-800 font-mono text-sm text-zinc-100">
                {server.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-zinc-100">{server.name}</p>
                <p className="font-mono text-xs text-zinc-600">{server.id}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-sm">
              <div>
                <dt className="text-[11px] tracking-widest text-zinc-600 uppercase">{t("members")}</dt>
                <dd className="text-zinc-200">{server.memberCount.toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-widest text-zinc-600 uppercase">{t("channels")}</dt>
                <dd className="text-zinc-200">{server.channelCount}</dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-widest text-zinc-600 uppercase">{t("health")}</dt>
                <dd
                  className={
                    server.healthScore >= 80
                      ? "text-brand"
                      : server.healthScore >= 60
                        ? "text-medium"
                        : "text-critical"
                  }
                >
                  {server.healthScore}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-widest text-zinc-600 uppercase">{t("openRisks")}</dt>
                <dd className="text-zinc-200">{totalOpenRisks(server)}</dd>
              </div>
            </dl>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
              <Badge
                variant={
                  server.collectionStatus === "active"
                    ? "brand"
                    : server.collectionStatus === "paused"
                      ? "medium"
                      : "critical"
                }
              >
                {server.collectionStatus}
              </Badge>
              <Link
                href={`/dashboard/servers/${server.id}`}
                className="font-mono text-sm text-brand hover:underline"
              >
                {t("open")} →
              </Link>
            </div>
          </Card>
        ))}

        {/* 새 서버 연결 카드 */}
        <Card className="flex flex-col items-center justify-center border-dashed p-8 text-center">
          <p className="font-mono text-3xl text-brand" aria-hidden>
            +
          </p>
          <h2 className="mt-4 font-semibold text-zinc-100">{t("connectTitle")}</h2>
          <p className="mt-2 text-sm text-zinc-400">{t("connectDesc")}</p>
          {/* 실제 설치 URL은 API에서 발급: GET /api/v1/guild-installations/install-url */}
          <a
            href={`${apiUrl}/api/v1/guild-installations/install-url`}
            className={`${buttonVariants({ variant: "primary" })} mt-6`}
          >
            {t("connectButton")}
          </a>
        </Card>
      </div>

      <p className="font-mono text-xs text-zinc-600">{common("mockNotice")}</p>
    </div>
  );
}

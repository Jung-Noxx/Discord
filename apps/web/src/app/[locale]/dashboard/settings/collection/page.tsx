"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";

type TierKey = "tierCore" | "tierMember" | "tierActivity" | "tierPresence" | "tierContent";

// 수집 설정: Core/Member/Activity/Presence/Content 등급 토글.
// 저장은 API 연동 시 구현 — 현재는 로컬 상태만 변경된다.
export default function CollectionSettingsPage() {
  const t = useTranslations("settings.collection");

  // 기본값은 기획서 §6 수집 등급 기준: Core 필수, Member/Activity/Presence 선택, Content 기본 OFF
  const [tiers, setTiers] = useState<Record<TierKey, boolean>>({
    tierCore: true,
    tierMember: true,
    tierActivity: false,
    tierPresence: false,
    tierContent: false,
  });

  const tierOrder: TierKey[] = ["tierCore", "tierMember", "tierActivity", "tierPresence", "tierContent"];

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      <div className="space-y-3">
        {tierOrder.map((key) => {
          const isCore = key === "tierCore";
          const isContent = key === "tierContent";
          const enabled = tiers[key];
          return (
            <Card key={key} className={isContent && enabled ? "border-critical/50" : ""}>
              <CardBody className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-semibold text-zinc-100">{t(key)}</p>
                    {isCore ? <Badge variant="brand">{t("required")}</Badge> : null}
                    {isContent ? <Badge variant="critical">OFF</Badge> : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-400">{t(`${key}Desc`)}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={t(key)}
                  disabled={isCore}
                  onClick={() => setTiers((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    enabled ? "bg-brand" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-zinc-950 transition-transform ${
                      enabled ? "translate-x-[22px]" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </CardBody>
            </Card>
          );
        })}
      </div>

      {/* Content 등급 경고: 기본 OFF 정책 (기획서 D-004/D-005) */}
      <Card className="border-critical/40 bg-critical/5">
        <CardBody>
          <p className="text-sm text-zinc-300">{t("contentWarning")}</p>
        </CardBody>
      </Card>

      <div>
        <Button type="button">{t("save")}</Button>
      </div>
    </div>
  );
}

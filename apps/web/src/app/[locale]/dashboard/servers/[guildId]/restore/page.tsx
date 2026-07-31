"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { getMockBackups } from "@/lib/mock/backups";
import { formatDateTime } from "@/lib/mock/types";

// 복구 마법사: 스냅샷 선택 → Dry-run → 승인 → 진행 → 결과 스텝퍼.
// 기본은 비파괴 모드이며(기획서 D-009), 현재는 흐름 미리보기 상태다.
export default function RestorePage({
  params,
}: {
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  const t = useTranslations("restore");
  const common = useTranslations("common");

  const steps = [
    t("stepSelect"),
    t("stepDryrun"),
    t("stepApprove"),
    t("stepProgress"),
    t("stepResult"),
  ];
  const [step, setStep] = useState(0);
  const [selectedSnapshot, setSelectedSnapshot] = useState<string | null>(null);

  const snapshots = getMockBackups(guildId).filter((s) => s.status === "completed");

  return (
    <div className="space-y-6">
      <SectionTitle title={t("title")} description={t("subtitle")} />

      {/* 스텝퍼 */}
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs ${
                index < step
                  ? "border-brand bg-brand/20 text-brand"
                  : index === step
                    ? "border-brand text-brand glow-box"
                    : "border-zinc-700 text-zinc-600"
              }`}
            >
              {index + 1}
            </span>
            <span
              className={`font-mono text-sm ${index === step ? "text-zinc-100" : "text-zinc-500"}`}
            >
              {label}
            </span>
            {index < steps.length - 1 ? <span className="text-zinc-700">→</span> : null}
          </li>
        ))}
      </ol>

      {/* 비파괴 모드 안내 (항상 표시) */}
      <Card className="border-brand/30 bg-brand/5">
        <CardBody>
          <p className="font-mono text-sm font-semibold text-brand">{t("nonDestructiveTitle")}</p>
          <p className="mt-1 text-sm text-zinc-400">{t("nonDestructiveDesc")}</p>
        </CardBody>
      </Card>

      {/* 단계 1: 스냅샷 선택 */}
      {step === 0 ? (
        <div className="space-y-3">
          {snapshots.map((snapshot) => (
            <Card
              key={snapshot.id}
              interactive
              className={`cursor-pointer p-5 ${
                selectedSnapshot === snapshot.id ? "border-brand/60 glow-box" : ""
              }`}
            >
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="snapshot"
                    value={snapshot.id}
                    checked={selectedSnapshot === snapshot.id}
                    onChange={() => setSelectedSnapshot(snapshot.id)}
                    className="accent-[#22ff88]"
                  />
                  <span className="font-mono text-sm text-zinc-100">{snapshot.id}</span>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {formatDateTime(snapshot.createdAt, locale)}
                </span>
              </label>
            </Card>
          ))}
        </div>
      ) : null}

      {/* 단계 2: Dry-run 미리보기 */}
      {step === 1 ? (
        <Card>
          <CardBody>
            <p className="font-mono text-sm font-semibold text-zinc-100">{t("dryrunTitle")}</p>
            <p className="mt-1 text-sm text-zinc-400">{t("dryrunDesc")}</p>
            <ul className="mt-4 space-y-2 font-mono text-sm">
              <li className="text-brand">+ {t("dryrunItem1")}</li>
              <li className="text-medium">~ {t("dryrunItem2")}</li>
              <li className="text-zinc-500">= {t("dryrunItem3")}</li>
            </ul>
            <Badge variant="brand" className="mt-4">
              {selectedSnapshot}
            </Badge>
          </CardBody>
        </Card>
      ) : null}

      {/* 단계 3~5: 후속 단계는 준비 중 */}
      {step >= 2 ? (
        <Card>
          <CardBody className="py-10 text-center">
            <Badge variant="muted">{common("comingSoon")}</Badge>
            <p className="mt-3 font-mono text-sm text-zinc-500">{t("mockNote")}</p>
          </CardBody>
        </Card>
      ) : null}

      {/* 이동 버튼 */}
      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          {t("prev")}
        </Button>
        {step === 1 ? (
          <Button type="button" onClick={() => setStep(2)}>
            {t("startDryrun")}
          </Button>
        ) : (
          <Button
            type="button"
            disabled={(step === 0 && !selectedSnapshot) || step >= steps.length - 1}
            onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
          >
            {t("next")}
          </Button>
        )}
      </div>
    </div>
  );
}

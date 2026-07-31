"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";

// 서버 상세 공통 탭 납비게이션 (개요/권한 맵/위험/타임라인/백업/복구).
export function ServerTabs({ guildId }: { guildId: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  const tabs = [
    { key: "overview", href: `/dashboard/servers/${guildId}`, exact: true },
    { key: "permissions", href: `/dashboard/servers/${guildId}/permissions`, exact: false },
    { key: "risks", href: `/dashboard/servers/${guildId}/risks`, exact: false },
    { key: "timeline", href: `/dashboard/servers/${guildId}/timeline`, exact: false },
    { key: "backups", href: `/dashboard/servers/${guildId}/backups`, exact: false },
    { key: "restore", href: `/dashboard/servers/${guildId}/restore`, exact: false },
  ] as const;

  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={`border-b-2 px-4 py-2.5 text-[15px] whitespace-nowrap transition-colors ${
              active
                ? "border-brand font-semibold text-brand"
                : "border-transparent text-zinc-400 hover:text-zinc-100"
            }`}
          >
            {t(tab.key)}
          </Link>
        );
      })}
    </div>
  );
}

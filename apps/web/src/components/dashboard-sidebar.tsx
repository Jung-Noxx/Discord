"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { mockServers } from "@/lib/mock/servers";

// 대시보드 사이드바: 서버 선택, 서버별 메뉴, 설정 메뉴.
// 가독성 원칙: 한글 라벨은 sans(Noto Sans KR), 영문 코드/숫자만 mono.
// API 연동 전이므로 서버 목록은 목업을 사용한다.
export function DashboardSidebar() {
  const t = useTranslations("nav");
  const common = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // 현재 경로에서 선택된 서버를 추론한다 (/dashboard/servers/:guildId/...).
  const selectedServer =
    mockServers.find((s) => pathname.includes(`/servers/${s.id}`)) ?? mockServers[0]!;

  const serverMenu = [
    { key: "overview", href: `/dashboard/servers/${selectedServer.id}`, icon: "◈" },
    { key: "permissions", href: `/dashboard/servers/${selectedServer.id}/permissions`, icon: "⛨" },
    { key: "risks", href: `/dashboard/servers/${selectedServer.id}/risks`, icon: "⚠" },
    { key: "timeline", href: `/dashboard/servers/${selectedServer.id}/timeline`, icon: "≋" },
    { key: "backups", href: `/dashboard/servers/${selectedServer.id}/backups`, icon: "▣" },
    { key: "restore", href: `/dashboard/servers/${selectedServer.id}/restore`, icon: "↺" },
  ] as const;

  const settingsMenu = [
    { key: "collection", href: "/dashboard/settings/collection", icon: "✛" },
    { key: "team", href: "/dashboard/settings/team", icon: "◉" },
    { key: "general", href: "/dashboard/settings/general", icon: "⚙" },
  ] as const;

  function isActive(href: string) {
    // 개요 페이지는 정확히 일치할 때만, 나머지는 접두 일치로 활성 표시
    return href.endsWith(selectedServer.id) ? pathname === href : pathname.startsWith(href);
  }

  function navLink(href: string, label: string, icon?: string) {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setOpen(false)}
        className={`flex items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-[15px] transition-colors ${
          active
            ? "border-brand bg-brand/10 font-semibold text-brand"
            : "border-transparent text-zinc-300 hover:bg-zinc-800/70 hover:text-zinc-50"
        }`}
      >
        {icon ? (
          <span className={`w-4 text-center font-mono text-sm ${active ? "text-brand" : "text-zinc-500"}`} aria-hidden>
            {icon}
          </span>
        ) : null}
        {label}
      </Link>
    );
  }

  function sectionLabel(label: string) {
    return (
      <p className="px-3 pb-1.5 text-xs font-semibold tracking-wider text-zinc-500">
        {label}
      </p>
    );
  }

  const nav = (
    <nav className="flex h-full flex-col gap-7 overflow-y-auto p-4">
      <Link href="/" className="px-2 pt-1 font-mono text-lg font-bold text-zinc-100">
        <span className="text-brand glow-text">&gt;_</span> {common("appName")}
      </Link>

      <div>
        {sectionLabel(t("selectServer"))}
        <div className="space-y-1">
          {mockServers.map((server) => {
            const selected = server.id === selectedServer.id;
            return (
              <Link
                key={server.id}
                href={`/dashboard/servers/${server.id}`}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-[15px] transition-colors ${
                  selected
                    ? "bg-zinc-800 font-semibold text-zinc-50"
                    : "text-zinc-300 hover:bg-zinc-800/70 hover:text-zinc-50"
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-700 font-mono text-[11px] font-semibold text-zinc-100">
                  {server.initials}
                </span>
                <span className="truncate">{server.name}</span>
                {/* 수집 상태 점: active=브랜드, paused=중간, error=치명 */}
                <span
                  className={`ml-auto h-2 w-2 shrink-0 rounded-full ${
                    server.collectionStatus === "active"
                      ? "bg-brand"
                      : server.collectionStatus === "paused"
                        ? "bg-medium"
                        : "bg-critical"
                  }`}
                  aria-hidden
                />
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        {sectionLabel(t("serverSection"))}
        <div className="space-y-0.5">
          {navLink("/dashboard", t("home"), "▤")}
          {navLink("/dashboard/servers", t("servers"), "⬡")}
          {serverMenu.map((item) => navLink(item.href, t(item.key), item.icon))}
        </div>
      </div>

      <div>
        {sectionLabel(t("settings"))}
        <div className="space-y-0.5">
          {settingsMenu.map((item) => navLink(item.href, t(item.key), item.icon))}
        </div>
      </div>

      <div className="mt-auto border-t border-line pt-4">
        <LocaleSwitcher />
        <p className="mt-3 px-1 font-mono text-[10px] text-zinc-600">
          {common("mockNotice")} · {locale.toUpperCase()}
        </p>
      </div>
    </nav>
  );

  return (
    <>
      {/* 모바일 메뉴 토글 버튼 */}
      <button
        type="button"
        aria-label={open ? t("closeMenu") : t("openMenu")}
        onClick={() => setOpen((v) => !v)}
        className="fixed top-3 left-3 z-50 rounded-md border border-line bg-panel p-2 text-zinc-300 lg:hidden"
      >
        <span className="font-mono text-sm">{open ? "✕" : "☰"}</span>
      </button>

      {/* 모바일 오버레이 */}
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-line bg-void transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {nav}
      </aside>
    </>
  );
}

import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { ServerTabs } from "@/components/server-tabs";
import { getMockServer } from "@/lib/mock/servers";

// 서버 상세 공통 레이아웃: 서버명 헤더 + 탭 납비게이션.
export default function ServerDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; guildId: string }>;
}) {
  const { locale, guildId } = use(params);
  setRequestLocale(locale);
  const server = getMockServer(guildId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-zinc-800 font-mono text-sm text-zinc-100">
          {server.initials}
        </span>
        <div>
          <p className="font-semibold text-zinc-100">{server.name}</p>
          <p className="font-mono text-xs text-zinc-600">{server.id}</p>
        </div>
      </div>
      <ServerTabs guildId={guildId} />
      {children}
    </div>
  );
}

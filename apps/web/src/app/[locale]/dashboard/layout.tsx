import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

// 대시보드 공통 레이아웃: 사이드바 + 콘텐츠 영역.
export default function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen">
      <DashboardSidebar />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:px-10">
        {/* 모바일 햄버거 버튼과 겹치지 않도록 상단 여백 */}
        <div className="pt-10 lg:pt-0">{children}</div>
      </main>
    </div>
  );
}

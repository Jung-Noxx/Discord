import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Noto_Sans_KR, JetBrains_Mono } from "next/font/google";
import { routing } from "@/i18n/routing";
import "./globals.css";

// 본문: 한글 최적화 산세리프 (Noto Sans KR)
const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans-kr",
  display: "swap",
});

// 코드/숫자/로고: 터미널 콘셉트 모노스페이스 (JetBrains Mono)
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-mono-jb",
  display: "swap",
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// 정적 생성 시 지원 로케일별 페이지를 미리 만든다.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });
  return {
    title: t("appName"),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  // 지원하지 않는 로케일 경로는 404로 처리한다.
  if (!(routing.locales as readonly string[]).includes(locale)) {
    notFound();
  }
  setRequestLocale(locale);
  // 클라이언트 컴포넌트(사이드바, 토글 등)에 메시지를 전달하기 위해 명시적으로 주입한다.
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body
        className={`${notoSansKr.variable} ${jetbrainsMono.variable} min-h-screen bg-void font-sans text-zinc-200 antialiased`}
      >
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/routing";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

// 랜딩 페이지: TeamNull 브랜딩(공허 + 터미널 콘솔 미학)의 제품 소개.
export default function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const t = useTranslations("landing");

  const features = [
    { title: t("feature1Title"), desc: t("feature1Desc"), icon: "!!" },
    { title: t("feature2Title"), desc: t("feature2Desc"), icon: "≋" },
    { title: t("feature3Title"), desc: t("feature3Desc"), icon: "▣" },
    { title: t("feature4Title"), desc: t("feature4Desc"), icon: "↺" },
  ];

  return (
    <>
      <SiteHeader />
      <main className="relative overflow-hidden">
        {/* 히어로 배경: 글로우 그리드 + 스캔라인 (순수 CSS) */}
        <div className="terminal-grid pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute inset-x-0 h-px bg-brand/30 animate-scanline"
          aria-hidden
        />

        <section className="relative mx-auto flex max-w-4xl flex-col items-center px-6 pt-24 pb-16 text-center">
          <p className="rounded-full border border-brand/30 bg-brand/5 px-4 py-1 font-mono text-xs tracking-widest text-brand uppercase">
            {t("badge")}
          </p>
          <p className="mt-6 font-mono text-sm text-brand-dim">
            <span className="animate-blink">▊</span> {t("kicker")}
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-50 sm:text-6xl">
            {t("title")}
            <br />
            <span className="text-brand glow-text">{t("titleAccent")}</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-zinc-400">{t("subtitle")}</p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className={buttonVariants({ variant: "primary" })}>
              {t("ctaPrimary")}
            </Link>
            <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
              {t("ctaSecondary")}
            </Link>
          </div>

          {/* 터미널 목업: 제품이 하는 일을 콘솔 출력으로 보여준다 */}
          <div className="glow-box mt-16 w-full max-w-2xl rounded-lg border border-line bg-panel text-left">
            <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-critical/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-medium/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-brand/70" />
            </div>
            <div className="space-y-2 px-5 py-4 font-mono text-sm">
              <p className="text-zinc-300">{t("terminalLine1")}</p>
              <p className="text-brand">{t("terminalLine2")}</p>
              <p className="text-critical">{t("terminalLine3")}</p>
              <p className="text-zinc-600">
                $ <span className="animate-blink text-brand">▊</span>
              </p>
            </div>
          </div>
        </section>

        <section className="relative mx-auto max-w-6xl px-6 pb-24">
          <h2 className="text-center font-mono text-2xl font-bold text-zinc-100">
            <span className="mr-2 text-brand">&gt;_</span>
            {t("featuresTitle")}
          </h2>
          <p className="mt-3 text-center text-zinc-400">{t("featuresSubtitle")}</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {features.map((feature) => (
              <Card key={feature.title} interactive className="p-6">
                <p className="font-mono text-2xl text-brand" aria-hidden>
                  {feature.icon}
                </p>
                <h3 className="mt-4 text-lg font-semibold text-zinc-100">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        <footer className="relative border-t border-line px-6 py-8 text-center font-mono text-xs text-zinc-600">
          {t("footer")}
        </footer>
      </main>
    </>
  );
}
